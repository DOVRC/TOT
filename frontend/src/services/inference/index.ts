export { executeInference, executeStructuredVisualObservation } from './engine';
export { detectLocalModelAvailability, isChromeDesktopCandidate } from './capability';
export { prepareOnDeviceModel } from './firebase-adapter';
export type { InferenceExecutionOptions } from './firebase-adapter';
export { resolveInferenceMode, isCloudAllowed } from './policy';
export type {
  InferenceRequest,
  InferenceResult,
  LocalModelAvailability,
  TextInferenceRequest,
  VisualInferenceRequest,
} from './types';
export { InferencePolicyError, InferenceRuntimeError } from './types';
