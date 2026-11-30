/**
 * DEMO GUIDANCE ONLY — Precision diagonal fold reference skill.
 * Proposed observable criteria for demonstration; not experimentally validated.
 * Collect original photographs with: consistent camera angle, contrasting background,
 * adequate lighting, correct + incorrect executions, and ambiguous cases.
 * Do not ship copyrighted photographs in the repository.
 */

export const precisionDiagonalFoldGuidance = {
  title: 'Precision diagonal fold',
  category: 'origami',
  description:
    'Fold a square sheet corner-to-corner so opposite corners align and the crease appears straight.',
  materials: ['One square sheet of paper', 'Flat surface'],
  prerequisites: ['Ability to hold two corners together'],
  difficulty: 'beginner' as const,
  estimatedDurationMinutes: 5,
  learningObjectives: [
    'Align opposite corners before creasing',
    'Produce a triangular folded shape',
    'Keep the main crease visually straight',
  ],
  intendedAudience: 'Beginners capturing contrastive fold examples',
  candidateObservableCriteria: [
    'Opposite corners appear aligned',
    'The resulting paper shape is triangular',
    'The main crease appears straight',
    'The visible edges appear reasonably aligned',
  ],
  possibleIncorrectExamples: [
    'Misaligned corners',
    'Skewed crease',
    'Uneven overlapping edges',
    'Incomplete fold',
  ],
  photoCaptureTips: [
    'Keep a consistent overhead or 45° camera angle',
    'Use a contrasting background',
    'Ensure adequate lighting without harsh glare',
    'Capture both correct and incorrect executions',
    'Include at least one ambiguous or partially obscured example',
  ],
  disclaimer:
    'These are proposed demonstration criteria, not experimentally validated performance claims.',
};
