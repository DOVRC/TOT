import {
  privateCriterionAssessmentModelSchema,
  practiceFeedbackSchema,
  type CriterionAssessmentStatus,
  type PracticeAttempt,
  type PracticeFeedback,
  type Skill,
  type SkillStep,
} from '../../domain/schemas';
import { executeInference, type InferenceExecutionOptions } from '../inference';
import { InferencePolicyError, InferenceRuntimeError } from '../inference/types';
import {
  getPrivateBlob,
  savePracticeAttempt,
  savePracticeFeedback,
  savePrivateBlob,
} from '../persistence/db';
import { createId } from '../master/ids';
import { resizeImageForInference, validateImageFile } from '../master/images';
import {
  countPriorNeedsWorkAttempts,
  criterionCorrectionsForFailures,
  selectProgressiveHints,
} from './learning';
import { applyEvidenceInvariants, buildEvidenceFirstPrompt } from './evidence';

export const APPRENTICE_ASSESSMENT_OPERATION = 'apprentice.private_criterion_assessment';

function parseJsonObject(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new InferenceRuntimeError(
      'MALFORMED_STRUCTURED_OUTPUT',
      'Model returned non-JSON structured output.',
    );
  }
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  const buffer =
    typeof blob.arrayBuffer === 'function'
      ? await blob.arrayBuffer()
      : await new Response(blob).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(binary)}`;
}

function deriveOverallStatus(
  criteria: Array<{ status: CriterionAssessmentStatus }>,
  insufficientEvidence: boolean,
): PracticeFeedback['overallStatus'] {
  const hasFail = criteria.some((c) => c.status === 'NOT_SATISFIED');
  const hasInsufficient = criteria.some((c) => c.status === 'INSUFFICIENT_EVIDENCE');
  const allPassOrNa = criteria.every(
    (c) => c.status === 'SATISFIED' || c.status === 'NOT_APPLICABLE',
  );
  // Prefer needs_work when any criterion clearly fails — do not let a single
  // insufficient row mask explicit error detection on other criteria.
  if (hasFail) return 'needs_work';
  if (allPassOrNa) return 'pass';
  if (insufficientEvidence || hasInsufficient) return 'abstain';
  return 'abstain';
}

export async function storePracticePhotograph(file: File): Promise<{
  localPhotoKey: string;
  mimeType: 'image/jpeg' | 'image/png';
  byteLength: number;
}> {
  validateImageFile(file);
  const processed = await resizeImageForInference(file);
  const localPhotoKey = createId('practice');
  await savePrivateBlob({
    id: localPhotoKey,
    kind: 'practice_photo',
    mimeType: processed.mimeType,
    blob: processed.blob,
    createdAt: new Date().toISOString(),
    neverSync: true,
  });
  return {
    localPhotoKey,
    mimeType: processed.mimeType,
    byteLength: processed.byteLength,
  };
}

export async function runPrivateCriterionAssessment(params: {
  skill: Skill;
  step: SkillStep;
  localPhotoKey: string;
  mimeType?: 'image/jpeg' | 'image/png';
  byteLength?: number;
  options?: InferenceExecutionOptions;
}): Promise<{ attempt: PracticeAttempt; feedback: PracticeFeedback }> {
  const criteria = params.step.acceptanceCriteria.filter((c) => c.expertApproved && !c.unverifiable);
  if (criteria.length === 0) {
    throw new InferencePolicyError(
      'NO_APPROVED_CRITERIA',
      'This step has no expert-approved observable criteria for private assessment.',
    );
  }

  const photo = await getPrivateBlob(params.localPhotoKey);
  if (!photo || photo.kind !== 'practice_photo' || !photo.neverSync) {
    throw new InferenceRuntimeError(
      'PRIVATE_PHOTO_MISSING',
      'Practice photograph is missing from on-device IndexedDB.',
    );
  }

  const dataUrl = await blobToDataUrl(photo.blob);
  const result = await executeInference(
    {
      kind: 'visual',
      operation: APPRENTICE_ASSESSMENT_OPERATION,
      classification: 'PRIVATE_LOCAL_ONLY',
      requestedMode: 'ONLY_ON_DEVICE',
      structuredOutput: 'apprentice_criterion',
      prompt: buildEvidenceFirstPrompt(params.step.title, params.step.instructions, criteria),
      image: {
        mimeType: (photo.mimeType as 'image/jpeg' | 'image/png') || 'image/jpeg',
        dataUrl,
        byteLength: photo.blob.size,
      },
    },
    {
      timeoutMs: 180_000,
      ...params.options,
    },
  );

  if (result.actualSource === 'IN_CLOUD') {
    throw new InferencePolicyError(
      'PRIVATE_CLOUD_LEAK',
      'Private practice assessment reported IN_CLOUD. Aborting.',
    );
  }

  const parsed = privateCriterionAssessmentModelSchema.safeParse(parseJsonObject(result.data));
  if (!parsed.success) {
    throw new InferenceRuntimeError(
      'STRUCTURED_OUTPUT_VALIDATION_FAILED',
      parsed.error.message,
    );
  }

  const allowedIds = new Set(criteria.map((c) => c.id));
  for (const row of parsed.data.criteria) {
    if (!allowedIds.has(row.criterionId)) {
      throw new InferenceRuntimeError(
        'STRUCTURED_OUTPUT_VALIDATION_FAILED',
        `Unknown criterionId in model output: ${row.criterionId}`,
      );
    }
  }

  // Require a status row for every approved criterion — missing rows are abstention, not success.
  const byId = new Map(parsed.data.criteria.map((c) => [c.criterionId, c]));
  const criterionObservations = criteria.map((c) => {
    const row = byId.get(c.id);
    if (!row) {
      return {
        criterionId: c.id,
        observation: 'Model omitted this criterion; treating as insufficient evidence.',
        status: 'INSUFFICIENT_EVIDENCE' as const,
        met: null,
        evidenceAvailability: 'NOT_OBSERVABLE' as const,
        featureVisible: false,
        evidenceSufficient: false,
        supportingObservation: 'Criterion omitted by model.',
        evaluable: false,
        invariantAdjusted: true,
      };
    }
    return applyEvidenceInvariants(row, c);
  });

  const insufficientEvidence =
    parsed.data.insufficientEvidence ||
    criterionObservations.some((c) => c.status === 'INSUFFICIENT_EVIDENCE');

  const priorNeedsWork = await countPriorNeedsWorkAttempts(params.skill.id, params.step.id);
  const failed = criterionObservations.some((c) => c.status === 'NOT_SATISFIED');
  const hints = failed
    ? selectProgressiveHints(params.step, priorNeedsWork + 1)
    : [];
  const corrections = criterionCorrectionsForFailures(params.step, criterionObservations);

  const attempt = {
    id: createId('attempt'),
    skillId: params.skill.id,
    stepId: params.step.id,
    localPhotoKey: params.localPhotoKey,
    mimeType: params.mimeType ?? (photo.mimeType as 'image/jpeg' | 'image/png'),
    byteLength: params.byteLength ?? photo.blob.size,
    createdAt: new Date().toISOString(),
    synced: false as const,
  };

  const feedback = practiceFeedbackSchema.parse({
    attemptId: attempt.id,
    skillId: params.skill.id,
    stepId: params.step.id,
    operation: APPRENTICE_ASSESSMENT_OPERATION,
    criterionObservations,
    detectedMistakes: parsed.data.detectedMistakes,
    suggestedCorrections: [
      ...new Set([...parsed.data.suggestedCorrections, ...corrections]),
    ],
    progressiveHintsShown: hints,
    insufficientEvidence,
    overallStatus: deriveOverallStatus(criterionObservations, insufficientEvidence),
    inferenceSource: result.actualSource,
    requestedMode: 'ONLY_ON_DEVICE',
    classification: 'PRIVATE_LOCAL_ONLY',
    privateDataLeftDevice: false,
    latencyMs: result.latencyMs,
    createdAt: new Date().toISOString(),
  });

  await savePracticeAttempt(attempt);
  await savePracticeFeedback(feedback);
  return { attempt, feedback };
}
