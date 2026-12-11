import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../../data/landingData';

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section
      id="faq"
      className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundColor: 'var(--dinovo-surface)',
        borderTop: '1px solid var(--dinovo-border)',
      }}
    >
      <div className="max-w-4xl mx-auto">
        <div className="text-center space-y-3">
          <span
            className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: 'rgba(135, 167, 208, 0.22)',
              color: 'var(--dinovo-navy)',
            }}
          >
            Questions &amp; Answers
          </span>
          <h2
            className="text-3xl sm:text-4xl font-extrabold tracking-tight"
            style={{ color: 'var(--dinovo-navy)' }}
          >
            Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-10 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <div
                key={item.question}
                className="rounded-2xl bg-white overflow-hidden"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggle(idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/70"
                >
                  <span className="text-sm sm:text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    style={{ color: 'var(--dinovo-slate-blue)' }}
                  />
                </button>

                {isOpen && (
                  <div
                    id={panelId}
                    className="px-5 pb-5 text-sm leading-relaxed"
                    style={{ color: 'var(--dinovo-slate-blue)' }}
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
