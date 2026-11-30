import type { LocalModelAvailability } from './types';
import {
  ON_DEVICE_MULTIMODAL_CREATE_OPTIONS,
  ON_DEVICE_TEXT_CREATE_OPTIONS,
} from './on-device-options';

interface LanguageModelApi {
  availability: (options?: unknown) => Promise<string> | string;
  create?: (options?: unknown) => Promise<unknown>;
}

declare global {
  interface Window {
    LanguageModel?: LanguageModelApi;
    ai?: {
      languageModel?: LanguageModelApi;
    };
  }
}

function mapAvailability(value: string): LocalModelAvailability {
  switch (value) {
    case 'available':
      return 'available';
    case 'downloadable':
      return 'downloadable';
    case 'downloading':
      return 'downloading';
    case 'unavailable':
      return 'unavailable';
    default:
      return 'unknown';
  }
}

export function isChromeDesktopCandidate(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent;
  const isChromium = /Chrome\//.test(ua) && !/Edg\//.test(ua);
  const isMobile = /Mobile|Android|iPhone|iPad/.test(ua);
  return isChromium && !isMobile;
}

export async function detectLocalModelAvailability(): Promise<{
  status: LocalModelAvailability;
  detail: string;
  promptApiPresent: boolean;
}> {
  if (typeof window === 'undefined') {
    return {
      status: 'unknown',
      detail: 'Window is unavailable.',
      promptApiPresent: false,
    };
  }

  if (!isChromeDesktopCandidate()) {
    return {
      status: 'unsupported_browser',
      detail:
        'On-device Gemini Nano via Firebase AI Logic requires Chrome on Desktop (version 139 or higher).',
      promptApiPresent: false,
    };
  }

  const api = window.LanguageModel ?? window.ai?.languageModel;
  if (!api || typeof api.availability !== 'function') {
    return {
      status: 'unavailable',
      detail:
        'Chrome Prompt API is not exposed. Enable chrome://flags/#prompt-api-for-gemini-nano-multimodal-input and ensure Chrome 139+.',
      promptApiPresent: false,
    };
  }

  try {
    // Chrome docs: pass the same options to availability() that create()/inference will use.
    const multimodalRaw = await api.availability(ON_DEVICE_MULTIMODAL_CREATE_OPTIONS);
    const multimodal = mapAvailability(String(multimodalRaw));
    if (
      multimodal === 'available' ||
      multimodal === 'downloading' ||
      multimodal === 'downloadable'
    ) {
      return {
        status: multimodal,
        detail: `Prompt API multimodal availability: ${String(multimodalRaw)}`,
        promptApiPresent: true,
      };
    }

    const textRaw = await api.availability(ON_DEVICE_TEXT_CREATE_OPTIONS);
    const textStatus = mapAvailability(String(textRaw));
    return {
      status: textStatus,
      detail: `Prompt API text availability: ${String(textRaw)} (multimodal: ${String(multimodalRaw)})`,
      promptApiPresent: true,
    };
  } catch (error) {
    return {
      status: 'initialization_failure',
      detail: error instanceof Error ? error.message : 'Failed to query Prompt API availability',
      promptApiPresent: true,
    };
  }
}
