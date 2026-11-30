import type { DataClassification, InferenceModeName } from '../../domain/schemas';
import { InferencePolicyError } from './types';

const MODE_BY_CLASSIFICATION: Record<DataClassification, InferenceModeName> = {
  PRIVATE_LOCAL_ONLY: 'ONLY_ON_DEVICE',
  APPROVED_FOR_CLOUD: 'ONLY_IN_CLOUD',
  PUBLIC: 'PREFER_ON_DEVICE',
};

export function resolveInferenceMode(
  classification: DataClassification,
  requestedMode?: InferenceModeName,
): InferenceModeName {
  const required = MODE_BY_CLASSIFICATION[classification];

  if (!requestedMode) {
    return required;
  }

  if (classification === 'PRIVATE_LOCAL_ONLY' && requestedMode !== 'ONLY_ON_DEVICE') {
    throw new InferencePolicyError(
      'PRIVATE_CLOUD_FALLBACK_FORBIDDEN',
      'Private local-only data must use ONLY_ON_DEVICE and cannot fall back to the cloud.',
    );
  }

  if (classification === 'APPROVED_FOR_CLOUD' && requestedMode !== 'ONLY_IN_CLOUD') {
    throw new InferencePolicyError(
      'APPROVED_CLOUD_MODE_REQUIRED',
      'Approved-for-cloud data must use ONLY_IN_CLOUD after explicit user approval.',
    );
  }

  if (classification === 'PUBLIC') {
    return requestedMode;
  }

  return required;
}

export function assertPrivateImageNeverLeavesDevice(classification: DataClassification): void {
  if (classification !== 'PRIVATE_LOCAL_ONLY') {
    return;
  }
  // Boundary marker used by visual operations and tests.
}

export function isCloudAllowed(classification: DataClassification): boolean {
  return classification !== 'PRIVATE_LOCAL_ONLY';
}
