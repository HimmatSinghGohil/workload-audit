import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_COPY } from '../data/content';

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  function toggleIndex(index: number) {
    setOpenIndex((current) => (current === index ? null : index));
  }

  return (
    <section
      aria-labelledby="faq-heading"
      className="section-pad border-t border-[var(--color-border)] bg-[var(--color-background)]"
    >
      <div className="section-container">
        <div className="max-w-[760px]">
          <h2 id="faq-heading" className="text-[var(--color-text-primary)]">
            {FAQ_COPY.headline}
          </h2>

          <div className="mt-12 border-t border-[var(--color-border)]">
            {FAQ_COPY.items.map((item, index) => {
              const isOpen = openIndex === index;
              const panelId = `faq-panel-${index}`;
              const buttonId = `faq-button-${index}`;

              return (
                <div
                  key={item.question}
                  className="border-b border-[var(--color-border)]"
                >
                  <h3 className="m-0">
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleIndex(index)}
                      className="faq-trigger"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 ease-out ${
                          isOpen ? 'rotate-180' : 'rotate-0'
                        }`}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>

                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="pb-6"
                    >
                      <p className="type-body max-w-[60ch] text-[var(--color-text-muted)]">
                        {item.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
