import {
  CHECKLIST_ITEMS,
  type ChecklistKey,
  type ChecklistState,
} from '../../data/hqContent';

interface ChecklistSectionProps {
  checklist: ChecklistState;
  onToggle: (key: ChecklistKey) => void;
}

export function ChecklistSection({ checklist, onToggle }: ChecklistSectionProps) {
  const completedCount = CHECKLIST_ITEMS.filter((item) => checklist[item.key]).length;

  return (
    <section aria-labelledby="hq-checklist-heading" className="space-y-4">
      <div className="space-y-1">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
          04 / Launch checklist
        </p>
        <h2
          id="hq-checklist-heading"
          className="font-heading text-[26px] font-bold leading-[1.2] text-[var(--color-text-primary)]"
        >
          Run the launch
        </h2>
      </div>

      <div className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
          {completedCount} of {CHECKLIST_ITEMS.length} complete
        </p>

        <ul className="mt-4 divide-y divide-[var(--color-border)]">
          {CHECKLIST_ITEMS.map((item) => {
            const checked = checklist[item.key];
            return (
              <li key={item.key}>
                <label className="flex min-h-[48px] cursor-pointer items-center gap-3.5 py-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(item.key)}
                    className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--color-text-primary)]"
                  />
                  <span
                    className={`text-[16px] leading-[1.5] ${
                      checked
                        ? 'text-[var(--color-text-muted)] line-through'
                        : 'text-[var(--color-text-primary)]'
                    }`}
                  >
                    {item.label}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
