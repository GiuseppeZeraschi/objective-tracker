import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { AddLinkEvidence } from './AddLinkEvidence';
import { AddNoteEvidence } from './AddNoteEvidence';
import { AddScreenshotEvidence } from './AddScreenshotEvidence';

const tabs = [
  { key: 'link', label: 'Link' },
  { key: 'screenshot', label: 'Screenshot' },
  { key: 'note', label: 'Note' },
] as const;
type TabKey = (typeof tabs)[number]['key'];

/** Tabbed "Add evidence" panel (WAI-ARIA tabs pattern, arrow keys switch tabs). */
export function AddEvidence({ objectiveId }: { objectiveId: string }) {
  const [active, setActive] = useState<TabKey>('link');
  // Changing the key remounts the form so it resets after a successful save
  const [formKey, setFormKey] = useState(0);
  const baseId = useId();
  const tabRefs = useRef<Record<TabKey, HTMLButtonElement | null>>({
    link: null,
    screenshot: null,
    note: null,
  });
  const onSaved = () => setFormKey((k) => k + 1);

  const onKeyDown = (e: KeyboardEvent) => {
    const index = tabs.findIndex((t) => t.key === active);
    let next: number;
    if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    const key = tabs[next]!.key;
    setActive(key);
    tabRefs.current[key]?.focus();
  };

  return (
    <section
      className="rounded-lg border border-gray-200 bg-white"
      aria-labelledby={`${baseId}-heading`}
    >
      <h2 id={`${baseId}-heading`} className="px-4 pt-4 text-lg font-semibold">
        Add evidence
      </h2>
      <div
        role="tablist"
        aria-label="Evidence type"
        className="flex gap-1 border-b border-gray-200 px-4 pt-2"
        onKeyDown={onKeyDown}
      >
        {tabs.map((t) => (
          <button
            key={t.key}
            ref={(el) => {
              tabRefs.current[t.key] = el;
            }}
            role="tab"
            type="button"
            id={`${baseId}-tab-${t.key}`}
            aria-selected={active === t.key}
            aria-controls={`${baseId}-panel`}
            tabIndex={active === t.key ? 0 : -1}
            onClick={() => setActive(t.key)}
            className={`-mb-px min-h-11 border-b-2 px-4 text-sm font-medium ${
              active === t.key
                ? 'border-accent-600 text-accent-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-tab-${active}`}
        className="p-4"
      >
        {active === 'link' && (
          <AddLinkEvidence key={formKey} objectiveId={objectiveId} onSaved={onSaved} />
        )}
        {active === 'screenshot' && (
          <AddScreenshotEvidence key={formKey} objectiveId={objectiveId} onSaved={onSaved} />
        )}
        {active === 'note' && (
          <AddNoteEvidence key={formKey} objectiveId={objectiveId} onSaved={onSaved} />
        )}
      </div>
    </section>
  );
}
