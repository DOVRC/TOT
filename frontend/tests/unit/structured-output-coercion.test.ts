import { describe, expect, it } from 'vitest';
import {
  coerceStringList,
  contrastiveComparisonSchema,
  singleImageAnalysisSchema,
} from '../../src/domain/schemas';

describe('coerceStringList', () => {
  it('wraps bare strings and extracts object text fields', () => {
    expect(coerceStringList('need side view')).toEqual(['need side view']);
    expect(coerceStringList([{ criterion: 'Corners meet' }, { text: 'Crease straight' }])).toEqual([
      'Corners meet',
      'Crease straight',
    ]);
    expect(coerceStringList(['a', '', 'b'])).toEqual(['a', 'b']);
  });
});

describe('contrastive structured output coercion', () => {
  it('accepts compare payloads with object criteria and string evidence', () => {
    const parsed = contrastiveComparisonSchema.parse({
      observableDifferences: ['clean diagonal vs skewed lines'],
      candidateCriteria: [{ criterion: 'Opposite corners meet before creasing' }],
      possibleErrors: 'corners miss',
      ambiguityNotes: [],
      additionalEvidenceNeeded: 'side-angle photo',
      insufficientEvidence: false,
    });
    expect(parsed.candidateCriteria).toEqual(['Opposite corners meet before creasing']);
    expect(parsed.possibleErrors).toEqual(['corners miss']);
    expect(parsed.additionalEvidenceNeeded).toEqual(['side-angle photo']);
  });

  it('accepts single-image payloads with mixed list shapes', () => {
    const parsed = singleImageAnalysisSchema.parse({
      exampleId: 'ex1',
      label: 'correct',
      observableDifferences: [{ description: 'single diagonal' }],
      visualCharacteristics: 'square outline',
      possibleErrors: [],
      evidence: ['line from corner to corner'],
      candidateCriteria: [{ text: 'Corners align' }],
      additionalEvidenceNeeded: 'close-up of crease',
      supportStatus: 'supported',
      insufficientEvidence: false,
    });
    expect(parsed.candidateCriteria).toEqual(['Corners align']);
    expect(parsed.additionalEvidenceNeeded).toEqual(['close-up of crease']);
    expect(parsed.visualCharacteristics).toEqual(['square outline']);
  });
});
