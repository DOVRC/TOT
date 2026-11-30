import type { Skill } from '../schemas';

/**
 * FIXTURE ONLY — handcrafted demonstration Skill Card.
 * Not collected from real experts. Not photographically validated.
 */
export const origamiCraneFixture: Skill = {
  id: 'fixture-origami-crane-v1',
  schemaVersion: 1,
  contentVersion: 1,
  title: 'Paper Crane — First Fold Sequence',
  description:
    'FIXTURE: A safe paper-folding demonstration used to validate TOT workflows before real expert capture.',
  category: 'origami',
  difficulty: 'beginner',
  estimatedDurationMinutes: 20,
  materials: ['One square sheet of paper (15cm x 15cm recommended)'],
  prerequisites: ['A flat surface', 'Ability to make crisp creases'],
  learningObjectives: [
    'Align opposite corners for a diagonal valley fold',
    'Establish a flat preliminary base',
  ],
  intendedAudience: 'Beginners exploring paper folding',
  authorId: 'fixture-author',
  visibility: 'public',
  publicationStatus: 'published',
  createdAt: '2026-11-30T00:00:00.000Z',
  updatedAt: '2026-11-30T00:00:00.000Z',
  remotePublished: false,
  steps: [
    {
      id: 'step-1',
      order: 1,
      title: 'Make the diagonal valley fold',
      instructions:
        'Place the square with the colored side down. Fold one corner to the opposite corner to form a triangle, then unfold.',
      correctExamples: [
        {
          id: 'c1',
          kind: 'correct',
          caption: 'FIXTURE DESCRIPTION: Corners align precisely; crease runs corner-to-corner.',
        },
      ],
      incorrectExamples: [
        {
          id: 'i1',
          kind: 'incorrect',
          caption: 'FIXTURE DESCRIPTION: Corners miss alignment; crease drifts off the diagonal.',
        },
      ],
      acceptanceCriteria: [
        {
          id: 'ac1',
          description: 'Opposite corners meet',
          observableEvidence: 'Both corner points occupy the same position with no visible offset.',
          sourceObservationIds: [],
          commonFailureConditions: ['Corners miss by several millimeters'],
          correctiveHints: ['Pinch corners together before creasing'],
          expertApproved: false,
          supportStatus: 'uncertain',
          insufficientEvidenceConditions: ['Photo too dark to see corner tips'],
          unverifiable: false,
        },
      ],
      commonMistakes: ['Folding without aligning corners first'],
      progressiveHints: ['Pinch the two corners together before pressing the crease.'],
    },
    {
      id: 'step-2',
      order: 2,
      title: 'Create the second diagonal',
      instructions:
        'Fold the remaining pair of opposite corners together, crease firmly, then unfold.',
      correctExamples: [
        {
          id: 'c2',
          kind: 'correct',
          caption: 'FIXTURE DESCRIPTION: Two clean diagonals cross at the paper center.',
        },
      ],
      incorrectExamples: [
        {
          id: 'i2',
          kind: 'incorrect',
          caption: 'FIXTURE DESCRIPTION: Second crease is shallow or curved.',
        },
      ],
      acceptanceCriteria: [
        {
          id: 'ac2',
          description: 'Diagonals intersect at center',
          observableEvidence: 'Crease intersection sits at the geometric center of the square.',
          sourceObservationIds: [],
          commonFailureConditions: ['Crease curves away from center'],
          correctiveHints: ['Re-fold using existing corner alignment'],
          expertApproved: false,
          supportStatus: 'uncertain',
          insufficientEvidenceConditions: ['Camera angle hides crease intersection'],
          unverifiable: false,
        },
      ],
      commonMistakes: ['Pressing only part of the crease'],
      progressiveHints: ['Use a fingernail or bone folder to sharpen the full crease.'],
    },
    {
      id: 'step-3',
      order: 3,
      title: 'Collapse into a preliminary base',
      instructions:
        'Bring the sides inward along the existing creases so the paper collapses into a smaller square (preliminary base).',
      correctExamples: [
        {
          id: 'c3',
          kind: 'correct',
          caption: 'FIXTURE DESCRIPTION: A layered square with four flaps meeting cleanly.',
        },
      ],
      incorrectExamples: [
        {
          id: 'i3',
          kind: 'incorrect',
          caption: 'FIXTURE DESCRIPTION: Layers twist; edges refuse to stack.',
        },
      ],
      acceptanceCriteria: [
        {
          id: 'ac3',
          description: 'Preliminary base is square and flat',
          observableEvidence: 'All outer edges align into a square stack without bulging layers.',
          sourceObservationIds: [],
          commonFailureConditions: ['Twisted layers', 'Bulging center'],
          correctiveHints: ['Revisit valley/mountain orientations'],
          expertApproved: false,
          supportStatus: 'uncertain',
          insufficientEvidenceConditions: ['Only one side of the stack is visible'],
          unverifiable: false,
        },
      ],
      commonMistakes: ['Forcing a collapse without established mountain/valley orientation'],
      progressiveHints: [
        'Revisit the diagonals and ensure valley/mountain orientations are consistent.',
      ],
    },
    {
      id: 'step-4',
      order: 4,
      title: 'Check readiness for bird base',
      instructions:
        'Confirm the preliminary base is crisp and flat before continuing toward the bird base in later practice.',
      correctExamples: [
        {
          id: 'c4',
          kind: 'correct',
          caption: 'FIXTURE DESCRIPTION: Flat layered square ready for the next sequence.',
        },
      ],
      incorrectExamples: [
        {
          id: 'i4',
          kind: 'incorrect',
          caption: 'FIXTURE DESCRIPTION: Soft edges and air pockets between layers.',
        },
      ],
      acceptanceCriteria: [
        {
          id: 'ac4',
          description: 'Base lies flat',
          observableEvidence: 'Paper rests fully against the table with no lifted corners.',
          sourceObservationIds: [],
          commonFailureConditions: ['Lifted corners', 'Air pockets'],
          correctiveHints: ['Re-crease each edge before continuing'],
          expertApproved: false,
          supportStatus: 'uncertain',
          insufficientEvidenceConditions: ['Photo taken at an extreme angle'],
          unverifiable: false,
        },
      ],
      commonMistakes: ['Rushing into later folds with a soft base'],
      progressiveHints: ['Re-crease each edge before continuing.'],
    },
  ],
};
