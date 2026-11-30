import type { MasterStudioStage } from '../../domain/schemas';

const STAGES: { id: MasterStudioStage; label: string }[] = [
  { id: 'define', label: '1. Define' },
  { id: 'capture', label: '2. Capture' },
  { id: 'analyze', label: '3. Analyze' },
  { id: 'review', label: '4. Review' },
  { id: 'consent', label: '5. Consent' },
  { id: 'synthesize', label: '6. Synthesize' },
  { id: 'card_review', label: '7. Card' },
  { id: 'transfer', label: '8. Transfer' },
];

export function StageNav(props: {
  stage: MasterStudioStage;
  onSelect: (stage: MasterStudioStage) => void;
}) {
  return (
    <ol className="flex flex-wrap gap-2" aria-label="Master Studio stages">
      {STAGES.map((item) => {
        const active = item.id === props.stage;
        return (
          <li key={item.id}>
            <button
              type="button"
              className={[
                'rounded-full px-3 py-1.5 text-xs transition-colors',
                active
                  ? 'bg-[var(--obsidian)] text-[var(--ivory)]'
                  : 'bg-[var(--surface)] text-[var(--obsidian)] hover:bg-[var(--surface-strong)]',
              ].join(' ')}
              aria-current={active ? 'step' : undefined}
              onClick={() => props.onSelect(item.id)}
            >
              {item.label}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
