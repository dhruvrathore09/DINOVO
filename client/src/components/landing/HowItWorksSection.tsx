const STEPS = [
  {
    step: '01',
    title: 'Register Your Restaurant',
    description: 'Set up your restaurant profile and choose your preferred service workflow.',
  },
  {
    step: '02',
    title: 'Add Categories & Dishes',
    description: 'Organize your menu items, descriptions, dietary indicators, and dish prices.',
  },
  {
    step: '03',
    title: 'Print Your Table QRs',
    description: 'Generate dedicated QR table stands for every table without future reprints.',
  },
  {
    step: '04',
    title: 'Welcome Guests Seamlessly',
    description: 'Guests scan at the table and order with waiters or online, based on your mode.',
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="py-16 sm:py-22 px-4 sm:px-6 lg:px-8"
      style={{ backgroundColor: '#F7F2E0' }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <span
            className="inline-block rounded-full px-3.5 py-1 text-xs font-semibold tracking-wide"
            style={{
              backgroundColor: 'rgba(112, 123, 109, 0.16)',
              color: '#3A3D3A',
              border: '1px solid rgba(112, 123, 109, 0.35)',
            }}
          >
            How It Works
          </span>
          <h2 className="font-fraunces text-3xl sm:text-4xl font-semibold text-[#3A3D3A]">
            From Paper Menus to{' '}
            <span className="italic font-normal" style={{ color: '#707B6D' }}>
              Digital Calm.
            </span>
          </h2>
          <p className="text-sm sm:text-base" style={{ color: '#707B6D' }}>
            Four straightforward steps to bring your dining room onto Dinovo.
          </p>
        </div>

        <div className="mt-12 relative">
          <div
            className="hidden lg:block absolute top-11 left-14 right-14 h-[1.5px]"
            style={{ backgroundColor: '#DAC2B2' }}
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="landing-card-pop relative rounded-3xl p-6"
                style={{
                  backgroundColor: '#FBF8EC',
                  border: '1px solid #DAC2B2',
                }}
              >
                <div
                  className="relative z-10 h-11 w-11 rounded-full flex items-center justify-center font-fraunces text-base font-bold mb-5"
                  style={{
                    backgroundColor: '#3A3D3A',
                    color: '#F7F2E0',
                  }}
                >
                  {item.step}
                </div>
                <h3 className="font-fraunces text-lg font-semibold text-[#3A3D3A]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: '#707B6D' }}>
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
