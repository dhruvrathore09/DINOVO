import { useState } from 'react';
import { LayoutDashboard, Smartphone } from 'lucide-react';

type DemoTab = 'guest' | 'owner';
type DemoMode = 'Manual' | 'Online';

const SAMPLE_DISHES = [
  { name: 'Paneer Tikka', category: 'Starters', note: 'Char-grilled cottage cheese' },
  { name: 'Dal Makhani', category: 'Mains', note: 'Slow-simmered black lentils' },
  { name: 'Masala Chai', category: 'Beverages', note: 'Freshly brewed spiced tea' },
];

export function DemoSection() {
  const [tab, setTab] = useState<DemoTab>('guest');
  const [mode, setMode] = useState<DemoMode>('Manual');
  const [selectedDish, setSelectedDish] = useState<string>('Paneer Tikka');

  return (
    <section
      id="product-demo"
      className="py-16 sm:py-22 px-4 sm:px-6 lg:px-8"
      style={{ backgroundColor: '#F7F2E0' }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <span
            className="inline-block rounded-full px-3.5 py-1 text-xs font-semibold tracking-wide"
            style={{
              backgroundColor: 'rgba(191, 137, 127, 0.2)',
              color: '#3A3D3A',
              border: '1px solid rgba(191, 137, 127, 0.4)',
            }}
          >
            Product Demo
          </span>
          <h2 className="font-fraunces text-3xl sm:text-4xl font-semibold text-[#3A3D3A]">
            Preview Both Sides of{' '}
            <span className="italic font-normal" style={{ color: '#707B6D' }}>
              the Experience.
            </span>
          </h2>
          <p className="text-sm sm:text-base" style={{ color: '#707B6D' }}>
            Placeholder interactive preview showing how guests and restaurant owners experience
            Dinovo.
          </p>
        </div>

        {/* Controls */}
        <div
          className="mt-10 rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4"
          style={{
            backgroundColor: '#FBF8EC',
            border: '1px solid #DAC2B2',
          }}
        >
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('guest')}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: tab === 'guest' ? '#3A3D3A' : '#F7F2E0',
                color: tab === 'guest' ? '#F7F2E0' : '#3A3D3A',
                border: '1px solid #DAC2B2',
              }}
            >
              <Smartphone className="h-4 w-4" />
              Guest Menu View
            </button>
            <button
              type="button"
              onClick={() => setTab('owner')}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: tab === 'owner' ? '#3A3D3A' : '#F7F2E0',
                color: tab === 'owner' ? '#F7F2E0' : '#3A3D3A',
                border: '1px solid #DAC2B2',
              }}
            >
              <LayoutDashboard className="h-4 w-4" />
              Owner Dashboard View
            </button>
          </div>

          <div
            className="inline-flex rounded-full p-1 self-start md:self-auto"
            style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
          >
            {(['Manual', 'Online'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setMode(option)}
                className="min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: mode === option ? '#BF897F' : 'transparent',
                  color: mode === option ? '#F7F2E0' : '#707B6D',
                }}
              >
                {option} Mode
              </button>
            ))}
          </div>
        </div>

        {/* Preview Card */}
        <div
          className="mt-5 rounded-3xl p-6 sm:p-8"
          style={{
            backgroundColor: '#FBF8EC',
            border: '1px solid #DAC2B2',
          }}
        >
          {tab === 'guest' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-3">
                <span
                  className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
                  style={{ backgroundColor: 'rgba(112, 123, 109, 0.16)', color: '#707B6D' }}
                >
                  Table 4 detected · Sample Preview
                </span>
                <h3 className="font-fraunces text-2xl font-semibold text-[#3A3D3A]">
                  Saffron Courtyard
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: '#707B6D' }}>
                  {mode === 'Manual'
                    ? 'Manual Mode is active: guests browse dishes on their phone and place orders directly with their waiter.'
                    : 'Online Mode is active: guests select dishes into an order list linked to Table 04.'}
                </p>
              </div>

              <div className="lg:col-span-7 space-y-3">
                {SAMPLE_DISHES.map((dish) => {
                  const isChosen = selectedDish === dish.name;
                  return (
                    <button
                      key={dish.name}
                      type="button"
                      onClick={() => setSelectedDish(dish.name)}
                      className="w-full text-left rounded-2xl p-4 flex items-center justify-between gap-4 min-h-[56px] cursor-pointer"
                      style={{
                        backgroundColor: isChosen ? 'rgba(218, 194, 178, 0.35)' : '#F7F2E0',
                        border: isChosen ? '1.5px solid #3A3D3A' : '1px solid #DAC2B2',
                      }}
                    >
                      <div>
                        <p className="text-sm font-bold text-[#3A3D3A]">{dish.name}</p>
                        <p className="text-xs mt-0.5" style={{ color: '#707B6D' }}>
                          {dish.category} · {dish.note}
                        </p>
                      </div>
                      <span
                        className="rounded-full px-3.5 py-1.5 text-xs font-semibold shrink-0"
                        style={{
                          backgroundColor: mode === 'Online' ? '#3A3D3A' : 'rgba(112, 123, 109, 0.16)',
                          color: mode === 'Online' ? '#F7F2E0' : '#3A3D3A',
                        }}
                      >
                        {mode === 'Online' ? (isChosen ? 'Selected' : 'Select') : 'Sample Item'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div
                className="rounded-2xl p-5"
                style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
              >
                <p className="text-xs font-semibold text-[#707B6D]">Active Workflow</p>
                <p className="font-fraunces text-xl font-semibold text-[#3A3D3A] mt-1">
                  {mode} Ordering
                </p>
                <p className="text-xs mt-2" style={{ color: '#707B6D' }}>
                  Toggle between waiter-assisted or direct digital ordering in one click.
                </p>
              </div>
              <div
                className="rounded-2xl p-5"
                style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
              >
                <p className="text-xs font-semibold text-[#707B6D]">Menu Control</p>
                <p className="font-fraunces text-xl font-semibold text-[#3A3D3A] mt-1">
                  Instant Updates
                </p>
                <p className="text-xs mt-2" style={{ color: '#707B6D' }}>
                  Mark dishes available or sold out and every table QR updates right away.
                </p>
              </div>
              <div
                className="rounded-2xl p-5"
                style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
              >
                <p className="text-xs font-semibold text-[#707B6D]">Table Stands</p>
                <p className="font-fraunces text-xl font-semibold text-[#3A3D3A] mt-1">
                  Unique QR per Table
                </p>
                <p className="text-xs mt-2" style={{ color: '#707B6D' }}>
                  Download printable table QR cards directly from your dashboard.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
