import {
  contrastiveComparisonSchema,
  singleImageAnalysisSchema,
  type ContrastiveComparison,
  type ExpertObservation,
  type InferenceSource,
  type SingleImageAnalysis,
  type SkillDraft,
} from '../../domain/schemas';
import { executeInference, type InferenceExecutionOptions } from '../inference';
import { InferencePolicyError, InferenceRuntimeError } from '../inference/types';
import { loadExpertPhotoDataUrl } from './images';
import { createId } from './ids';

export const CONTRASTIVE_OPERATION = 'master.contrastive_visual_analysis';
export const SINGLE_IMAGE_OPERATION = 'master.private_example_analysis';
export const COMPARE_OPERATION = 'master.contrastive_observation_compare';

export interface ContrastiveAnalysisProgress {
  phase: 'per_image' | 'compare' | 'done';
  completedImages: number;
  totalImages: number;
  elapsedMs: number;
  lastSource?: InferenceSource;
}

export interface ContrastiveAnalysisResult {
  perImage: SingleImageAnalysis[];
  comparison: ContrastiveComparison;
  observations: ExpertObservation[];
  totalLatencyMs: number;
  sources: InferenceSource[];
  privateDataLeftDevice: false;
}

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

function buildSingleImagePrompt(example: {
  id: string;
  label: 'correct' | 'incorrect';
  expertExplanation?: string;
}): string {
  return [
    'You analyze a single still photograph of a practical skill attempt.',
    'Return compact JSON only with keys:',
    'exampleId, label, observableDifferences, visualCharacteristics, possibleErrors, evidence,',
    'candidateCriteria, additionalEvidenceNeeded, supportStatus, insufficientEvidence, caution.',
    'observableDifferences, visualCharacteristics, possibleErrors, evidence, candidateCriteria,',
    'and additionalEvidenceNeeded MUST each be JSON arrays of plain strings (not objects).',
    'supportStatus must be one of: supported, not_supported, uncertain, not_observable.',
    'Do not invent motion, force, timing, or invisible properties from a still image.',
    'If evidence is weak, set insufficientEvidence=true and explain briefly in caution.',
    `exampleId=${example.id}`,
    `label=${example.label}`,
    example.expertExplanation ? `expertNote=${example.expertExplanation}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function buildComparePrompt(analyses: SingleImageAnalysis[]): string {
  return [
    'Compare these structured observations from correct vs incorrect skill photographs.',
    'Return compact JSON only with keys:',
    'observableDifferences, candidateCriteria, possibleErrors, ambiguityNotes,',
    'additionalEvidenceNeeded, insufficientEvidence.',
    'observableDifferences, candidateCriteria, possibleErrors, ambiguityNotes,',
    'and additionalEvidenceNeeded MUST each be JSON arrays of plain strings (not objects).',
    'Example shape: {"observableDifferences":["..."],"candidateCriteria":["..."],',
    '"possibleErrors":["..."],"ambiguityNotes":["..."],"additionalEvidenceNeeded":["..."],',
    '"insufficientEvidence":false}',
    'Do not reference photographs leaving the device. Work only from the structured notes.',
    'Input analyses JSON:',
    JSON.stringify(analyses),
  ].join('\n');
}

export async function runContrastiveVisualAnalysis(
  draft: SkillDraft,
  stepId: string,
  options: InferenceExecutionOptions & {
    onAnalysisProgress?: (progress: ContrastiveAnalysisProgress) => void;
  } = {},
): Promise<ContrastiveAnalysisResult> {
  const examples = draft.examples.filter((e) => e.stepId === stepId && e.localAssetKey);
  if (examples.length < 2) {
    throw new InferencePolicyError(
      'INSUFFICIENT_EXAMPLES',
      'Contrastive analysis requires at least one correct and one incorrect photograph for the step.',
    );
  }
  const hasCorrect = examples.some((e) => e.label === 'correct');
  const hasIncorrect = examples.some((e) => e.label === 'incorrect');
  if (!hasCorrect || !hasIncorrect) {
    throw new InferencePolicyError(
      'MISSING_CONTRAST_PAIR',
      'Provide both correct and incorrect labeled photographs before analysis.',
    );
  }

  const started = performance.now();
  const perImage: SingleImageAnalysis[] = [];
  const sources: InferenceSource[] = [];

  for (let i = 0; i < examples.length; i += 1) {
    const example = examples[i]!;
    options.onAnalysisProgress?.({
      phase: 'per_image',
      completedImages: i,
      totalImages: examples.length,
      elapsedMs: Math.round(performance.now() - started),
    });

    const photo = await loadExpertPhotoDataUrl(example.localAssetKey!);
    if (!photo) {
      throw new InferenceRuntimeError(
        'PRIVATE_PHOTO_MISSING',
        `Private photograph for example ${example.id} is missing from IndexedDB.`,
      );
    }

    // PRIVATE_LOCAL_ONLY + visual => ONLY_ON_DEVICE enforced by engine/policy.
    const result = await executeInference(
      {
        kind: 'visual',
        operation: SINGLE_IMAGE_OPERATION,
        classification: 'PRIVATE_LOCAL_ONLY',
        requestedMode: 'ONLY_ON_DEVICE',
        prompt: buildSingleImagePrompt(example),
        image: {
          mimeType: photo.mimeType,
          dataUrl: photo.dataUrl,
          byteLength: photo.byteLength,
        },
      },
      options,
    );

    if (result.actualSource === 'IN_CLOUD') {
      throw new InferencePolicyError(
        'PRIVATE_CLOUD_LEAK',
        'Private photograph inference reported IN_CLOUD. Aborting.',
      );
    }

    const parsed = singleImageAnalysisSchema.safeParse({
      ...(parseJsonObject(result.data) as object),
      exampleId: example.id,
      label: example.label,
    });
    if (!parsed.success) {
      throw new InferenceRuntimeError(
        'STRUCTURED_OUTPUT_VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    perImage.push(parsed.data);
    sources.push(result.actualSource);
  }

  options.onAnalysisProgress?.({
    phase: 'compare',
    completedImages: examples.length,
    totalImages: examples.length,
    elapsedMs: Math.round(performance.now() - started),
    lastSource: sources[sources.length - 1],
  });

  const compareResult = await executeInference(
    {
      kind: 'text',
      operation: COMPARE_OPERATION,
      classification: 'PRIVATE_LOCAL_ONLY',
      requestedMode: 'ONLY_ON_DEVICE',
      prompt: buildComparePrompt(perImage),
    },
    options,
  );
  sources.push(compareResult.actualSource);

  const comparisonParsed = contrastiveComparisonSchema.safeParse(
    parseJsonObject(compareResult.data),
  );
  if (!comparisonParsed.success) {
    throw new InferenceRuntimeError(
      'STRUCTURED_OUTPUT_VALIDATION_FAILED',
      comparisonParsed.error.message,
    );
  }

  const observations = materializeObservations(draft.id, stepId, perImage, comparisonParsed.data);

  options.onAnalysisProgress?.({
    phase: 'done',
    completedImages: examples.length,
    totalImages: examples.length,
    elapsedMs: Math.round(performance.now() - started),
    lastSource: compareResult.actualSource,
  });

  return {
    perImage,
    comparison: comparisonParsed.data,
    observations,
    totalLatencyMs: Math.round(performance.now() - started),
    sources,
    privateDataLeftDevice: false,
  };
}

function materializeObservations(
  skillId: string,
  stepId: string,
  perImage: SingleImageAnalysis[],
  comparison: ContrastiveComparison,
): ExpertObservation[] {
  const stamp = new Date().toISOString();
  const observations: ExpertObservation[] = [];

  for (const note of comparison.observableDifferences) {
    observations.push({
      id: createId('obs'),
      skillId,
      stepId,
      exampleIds: perImage.map((p) => p.exampleId),
      observation: note,
      contrastNote: 'Derived from correct vs incorrect comparison',
      evidence: note,
      supportStatus: comparison.insufficientEvidence ? 'uncertain' : 'supported',
      origin: 'ai_suggested',
      expertApproved: false,
      approvedForCloud: false,
      createdAt: stamp,
    });
  }

  for (const analysis of perImage) {
    for (const feature of analysis.visualCharacteristics.slice(0, 3)) {
      observations.push({
        id: createId('obs'),
        skillId,
        stepId,
        exampleIds: [analysis.exampleId],
        observation: `[${analysis.label}] ${feature}`,
        evidence: analysis.evidence[0],
        supportStatus: analysis.supportStatus,
        candidateAcceptanceCriterion: analysis.candidateCriteria[0],
        additionalEvidenceNeeded: analysis.additionalEvidenceNeeded[0],
        origin: 'ai_suggested',
        expertApproved: false,
        approvedForCloud: false,
        createdAt: stamp,
      });
    }
  }

  for (const criterion of comparison.candidateCriteria) {
    observations.push({
      id: createId('obs'),
      skillId,
      stepId,
      exampleIds: perImage.map((p) => p.exampleId),
      observation: `Candidate criterion: ${criterion}`,
      candidateAcceptanceCriterion: criterion,
      supportStatus: 'uncertain',
      origin: 'ai_suggested',
      expertApproved: false,
      approvedForCloud: false,
      createdAt: stamp,
    });
  }

  if (observations.length === 0) {
    observations.push({
      id: createId('obs'),
      skillId,
      stepId,
      exampleIds: perImage.map((p) => p.exampleId),
      observation:
        'Model returned no clear contrastive differences. Capture clearer photographs or add expert notes.',
      supportStatus: 'uncertain',
      origin: 'ai_suggested',
      expertApproved: false,
      approvedForCloud: false,
      createdAt: stamp,
      additionalEvidenceNeeded: comparison.additionalEvidenceNeeded[0],
    });
  }

  return observations;
}
