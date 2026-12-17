import { Check, Layers, Smartphone, Users } from 'lucide-react';

const HIGHLIGHTS = [
  'Replace costly menu reprints whenever seasonal dishes or prices change.',
  'Run classic waiter-led service without extra counter hardware.',
  'Turn on table-linked online ordering on the same QR stands when ready.',
];

export function AboutSection() {
  return (
    <section
      id="about-us"
      className="py-16 sm:py-22 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundColor: '#FBF8EC',
        borderTop: '1px solid #DAC2B2',
        borderBottom: '1px solid #DAC2B2',
      }}
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <span
            className="inline-block rounded-full px-3.5 py-1 text-xs font-semibold tracking-wide"
            style={{
              backgroundColor: 'rgba(218, 194, 178, 0.5)',
              color: '#3A3D3A',
              border: '1px solid #DAC2B2',
            }}
          >
            About Us
          </span>

          <h2 className="font-fraunces text-3xl sm:text-4xl font-semibold leading-tight text-[#3A3D3A]">
            Designed Around Real{' '}
            <span className="italic font-normal" style={{ color: '#707B6D' }}>
              Hospitality.
            </span>
          </h2>

          <p className="text-base leading-relaxed" style={{ color: '#707B6D' }}>
            Every restaurant has its own rhythm. Dinovo brings digital menus, table QR
            management, guest engagement, and insights into one calm platform—without forcing
            traditional dining rooms into rigid software workflows.
          </p>

          <ul className="space-y-3 pt-1">
            {HIGHLIGHTS.map((text) => (
              <li key={text} className="flex items-start gap-3 text-sm text-[#3A3D3A]">
                <span
                  className="mt-0.5 h-5 w-5 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'rgba(191, 137, 127, 0.25)',
                    color: '#3A3D3A',
                  }}
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div
            className="rounded-3xl p-6"
            style={{
              backgroundColor: '#F7F2E0',
              border: '1px solid #DAC2B2',
            }}
          >
            <div className="flex items-center gap-3.5">
              <span
                className="h-11 w-11 rounded-2xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
              >
                <Users className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#707B6D]">
                  Manual Mode
                </p>
                <h3 className="font-fraunces text-lg font-semibold text-[#3A3D3A]">
                  Traditional Waiter Service
                </h3>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: '#707B6D' }}>
              Guests scan the table stand to browse a clean digital menu and place their order
              directly with your staff—zero extra POS setup needed.
            </p>
          </div>

          <div
            className="rounded-3xl p-6"
            style={{
              backgroundColor: '#F7F2E0',
              border: '1px solid #DAC2B2',
            }}
          >
            <div className="flex items-center gap-3.5">
              <span
                className="h-11 w-11 rounded-2xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: '#BF897F', color: '#F7F2E0' }}
              >
                <Smartphone className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#707B6D]">
                  Online Mode
                </p>
                <h3 className="font-fraunces text-lg font-semibold text-[#3A3D3A]">
                  Direct Table Ordering
                </h3>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: '#707B6D' }}>
              Enable cart selection and table-tagged order submission on the exact same QR codes
              whenever self-service fits your dining room.
            </p>
          </div>

          <div
            className="rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs font-semibold"
            style={{
              backgroundColor: 'rgba(112, 123, 109, 0.14)',
              color: '#3A3D3A',
              border: '1px solid rgba(112, 123, 109, 0.3)',
            }}
          >
            <Layers className="h-4 w-4 shrink-0 text-[#707B6D]" />
            Switch modes anytime from Settings without reprinting your table QR stands.
          </div>
        </div>
      </div>
    </section>
  );
}
