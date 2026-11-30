/**
 * Official Firebase AI Logic / Chrome Prompt API language + modality options.
 * Always pass the same options to LanguageModel.availability() and create()/onDeviceParams.
 * Supported Prompt API language codes currently include: en, ja, es, de, fr.
 */
export const ON_DEVICE_TEXT_CREATE_OPTIONS = {
  expectedInputs: [{ type: 'text' as const, languages: ['en'] }],
  expectedOutputs: [{ type: 'text' as const, languages: ['en'] }],
};

export const ON_DEVICE_MULTIMODAL_CREATE_OPTIONS = {
  expectedInputs: [{ type: 'text' as const, languages: ['en'] }, { type: 'image' as const }],
  expectedOutputs: [{ type: 'text' as const, languages: ['en'] }],
};
