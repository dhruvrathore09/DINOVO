import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { scrollToLandingSection } from './Navbar';

interface HeroSectionProps {
  onGetStarted: () => void;
}

const SCENE_BASE_WIDTH = 680;
const SCENE_BASE_HEIGHT = 480;

const DASHBOARD_DISHES = [
  { name: 'Paneer Tikka', status: 'Available', price: '₹260' },
  { name: 'Dal Makhani', status: 'Available', price: '₹290' },
  { name: 'Masala Chai', status: 'Available', price: '₹80' },
];

const PHONE_ITEMS = [
  { name: 'Paneer Tikka', tag: 'Starter', price: '₹260' },
  { name: 'Dal Makhani', tag: 'Main', price: '₹290' },
  { name: 'Masala Chai', tag: 'Beverage', price: '₹80' },
];

export function HeroSection({ onGetStarted }: HeroSectionProps) {
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const [sceneScale, setSceneScale] = useState(1);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [spotPos, setSpotPos] = useState({ x: 74, y: 48 });
  const [hoveredHeadline, setHoveredHeadline] = useState<'owner' | 'guest' | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReduceMotion(motionQuery.matches);
    syncMotion();
    motionQuery.addEventListener('change', syncMotion);
    return () => motionQuery.removeEventListener('change', syncMotion);
  }, []);

  useEffect(() => {
    const node = stageContainerRef.current;
    if (!node) return;

    const updateScale = () => {
      const availableWidth = node.clientWidth;
      if (!availableWidth) return;
      const widthScale = availableWidth / SCENE_BASE_WIDTH;
      const isShortDesktop = window.innerWidth >= 1024 && window.innerHeight <= 800;
      const maxScale = isShortDesktop ? 1.04 : window.innerWidth >= 1440 ? 1.24 : 1.15;
      setSceneScale(Math.max(0.44, Math.min(maxScale, widthScale)));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(node);
    window.addEventListener('resize', updateScale, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reduceMotion || window.innerWidth < 1024) return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const pctX = ((e.clientX - rect.left) / rect.width) * 100;
    const pctY = ((e.clientY - rect.top) / rect.height) * 100;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setSpotPos({ x: Number(pctX.toFixed(1)), y: Number(pctY.toFixed(1)) });
    setTilt({
      x: Number((-ny * 4.2).toFixed(2)),
      y: Number((nx * 5.8).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
    setSpotPos({ x: 74, y: 48 });
    setHoveredHeadline(null);
  };

  const scaledHeight = Math.round(SCENE_BASE_HEIGHT * sceneScale);

  return (
    <section
      id="home"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-x-clip flex items-center min-h-[calc(100svh-72px)] py-6 sm:py-8 lg:py-4 px-5 sm:px-8 lg:px-10"
      style={{
        background: `radial-gradient(circle at ${spotPos.x}% ${spotPos.y}%, rgba(191, 137, 127, 0.16) 0%, rgba(218, 194, 178, 0.24) 24%, rgba(247, 242, 224, 0) 58%), #F7F2E0`,
        color: '#3A3D3A',
      }}
    >
      <div className="relative max-w-[1440px] mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-4 items-center">
        {/* Left Column: Copy */}
        <div className="lg:col-span-5 space-y-4 sm:space-y-5 lg:pr-2">
          <h1 className="font-fraunces text-[2.45rem] sm:text-5xl lg:text-[3.05rem] xl:text-[3.55rem] 2xl:text-[3.85rem] font-semibold leading-[1.08] tracking-tight text-[#3A3D3A]">
            <span
              className="hero-phrase xl:whitespace-nowrap cursor-default pb-1"
              onMouseEnter={() => setHoveredHeadline('owner')}
              onMouseLeave={() => setHoveredHeadline(null)}
            >
              Smarter Restaurants.
            </span>
            <span
              className="hero-phrase-accent block italic font-normal mt-0.5 cursor-default w-fit pb-1 pr-1"
              onMouseEnter={() => setHoveredHeadline('guest')}
              onMouseLeave={() => setHoveredHeadline(null)}
            >
              Better Experiences.
            </span>
          </h1>

          <p
            className="text-base sm:text-lg leading-relaxed max-w-xl"
            style={{ color: '#3A3D3A' }}
          >
            Manage your restaurant digitally with smart QR menus, flexible ordering, customer
            engagement and AI-powered insights, all in one platform.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-full text-sm font-semibold cursor-pointer shadow-md hover:opacity-90"
              style={{
                backgroundColor: '#3A3D3A',
                color: '#F7F2E0',
              }}
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </button>

            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                scrollToLandingSection('features');
              }}
              className="inline-flex items-center justify-center min-h-[48px] px-7 rounded-full text-sm font-semibold hover:bg-[#DAC2B2]/35"
              style={{
                border: '1.5px solid #3A3D3A',
                color: '#3A3D3A',
              }}
            >
              Explore Features
            </a>
          </div>

          <div className="pt-1 space-y-1.5">
            <p className="text-xs sm:text-sm font-medium" style={{ color: '#707B6D' }}>
              Built for traditional restaurants and modern dining experiences.
            </p>
            <p className="text-xs font-semibold tracking-wide" style={{ color: '#3A3D3A' }}>
              Smart Table QRs · Manual or Online Mode · Zero App Download
            </p>
          </div>
        </div>

        {/* Right Column: Spacious Single 3D Scene (QR Stand + Laptop + 9:16 Phone) */}
        <div className="lg:col-span-7 flex justify-center lg:justify-end w-full">
          <div
            ref={stageContainerRef}
            className="w-full max-w-[860px] flex justify-center items-center"
            style={{ height: `${scaledHeight}px` }}
          >
            <div
              className="relative shrink-0 origin-center"
              style={{
                width: `${SCENE_BASE_WIDTH}px`,
                height: `${SCENE_BASE_HEIGHT}px`,
                transform: `scale(${sceneScale})`,
                perspective: '1400px',
              }}
            >
              {/* Interactive 3D Tilt Stage */}
              <div
                className="relative w-full h-full transition-transform duration-300 ease-out"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                }}
              >
                {/* Architectural Soft Sandstone Outer Arch Frame */}
                <div
                  className="absolute left-[126px] top-[6px] w-[416px] h-[406px] rounded-t-full"
                  style={{
                    border: '1.5px solid rgba(218, 194, 178, 0.9)',
                    background:
                      'linear-gradient(180deg, rgba(218, 194, 178, 0.22) 0%, rgba(218, 194, 178, 0.04) 100%)',
                    transform: 'translateZ(-78px)',
                  }}
                  aria-hidden="true"
                />

                {/* Salmon Pink Arch Backdrop */}
                <div
                  className="absolute left-[142px] top-[20px] w-[384px] h-[392px] rounded-t-full overflow-hidden"
                  style={{
                    background:
                      'linear-gradient(175deg, #CA968C 0%, #BF897F 55%, #B27B71 100%)',
                    transform: 'translateZ(-70px)',
                    boxShadow:
                      'inset 0 16px 36px rgba(247, 242, 224, 0.22), 0 18px 36px -22px rgba(58, 61, 58, 0.25)',
                  }}
                  aria-hidden="true"
                >
                  {/* Subtle inner arch rim & warm tonal shading */}
                  <div
                    className="absolute inset-3 rounded-t-full"
                    style={{
                      borderTop: '1px solid rgba(247, 242, 224, 0.28)',
                      borderLeft: '1px solid rgba(247, 242, 224, 0.16)',
                      borderRight: '1px solid rgba(247, 242, 224, 0.16)',
                    }}
                  />
                </div>

                {/* Olive Slate Botanical Sprigs (every leaf anchored cleanly to the stem) */}
                <svg
                  viewBox="0 0 110 140"
                  className="absolute left-[74px] top-[98px] w-[86px] h-[110px] pointer-events-none transition-transform duration-500 ease-out"
                  style={{
                    transform: `translateZ(-64px) rotate(${tilt.y * -0.7}deg)`,
                    opacity: 0.78,
                  }}
                  fill="none"
                  aria-hidden="true"
                >
                  {/* Main curved stem */}
                  <path
                    d="M84 130C78 90 62 56 34 26"
                    stroke="#707B6D"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  {/* Terminal tip leaf anchored at (34, 26) */}
                  <path
                    d="M34 26C21 20 15 11 19 6C29 8 36 16 34 26Z"
                    fill="rgba(112, 123, 109, 0.28)"
                    stroke="#707B6D"
                    strokeWidth="1.2"
                  />
                  <path d="M34 26L23 12" stroke="#707B6D" strokeWidth="0.9" strokeLinecap="round" />

                  {/* Upper-left leaf anchored at (48, 43) */}
                  <path
                    d="M48 43C33 41 22 33 24 23C36 24 47 32 48 43Z"
                    fill="rgba(112, 123, 109, 0.24)"
                    stroke="#707B6D"
                    strokeWidth="1.2"
                  />
                  <path d="M48 43L31 30" stroke="#707B6D" strokeWidth="0.9" strokeLinecap="round" />

                  {/* Mid-left leaf anchored at (62, 65) */}
                  <path
                    d="M62 65C45 66 34 57 36 47C48 47 60 54 62 65Z"
                    fill="rgba(112, 123, 109, 0.22)"
                    stroke="#707B6D"
                    strokeWidth="1.2"
                  />
                  <path d="M62 65L44 54" stroke="#707B6D" strokeWidth="0.9" strokeLinecap="round" />

                  {/* Lower-left leaf anchored at (74, 92) */}
                  <path
                    d="M74 92C58 95 47 87 49 77C61 76 72 82 74 92Z"
                    fill="rgba(112, 123, 109, 0.18)"
                    stroke="#707B6D"
                    strokeWidth="1.2"
                  />
                  <path d="M74 92L57 83" stroke="#707B6D" strokeWidth="0.9" strokeLinecap="round" />
                </svg>

                <svg
                  viewBox="0 0 90 115"
                  className="absolute right-[84px] top-[52px] w-[70px] h-[90px] pointer-events-none transition-transform duration-500 ease-out"
                  style={{
                    transform: `translateZ(-64px) rotate(${tilt.y * 0.7}deg)`,
                    opacity: 0.72,
                  }}
                  fill="none"
                  aria-hidden="true"
                >
                  {/* Main curved stem */}
                  <path
                    d="M20 104C26 70 40 42 62 20"
                    stroke="#707B6D"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                  {/* Terminal tip leaf anchored at (62, 20) */}
                  <path
                    d="M62 20C62 10 69 4 75 8C74 17 68 22 62 20Z"
                    fill="rgba(112, 123, 109, 0.25)"
                    stroke="#707B6D"
                    strokeWidth="1.15"
                  />
                  {/* Upper-right leaf anchored at (50, 34) */}
                  <path
                    d="M50 34C62 32 70 23 67 14C57 16 49 24 50 34Z"
                    fill="rgba(112, 123, 109, 0.22)"
                    stroke="#707B6D"
                    strokeWidth="1.15"
                  />
                  {/* Lower-right leaf anchored at (36, 56) */}
                  <path
                    d="M36 56C50 56 60 48 58 38C47 38 37 45 36 56Z"
                    fill="rgba(112, 123, 109, 0.18)"
                    stroke="#707B6D"
                    strokeWidth="1.15"
                  />
                </svg>

                {/* Round Soft Sandstone Platform */}
                <div
                  className="absolute left-1/2 -translate-x-1/2 bottom-[14px] w-[636px] h-[116px] rounded-full"
                  style={{
                    background:
                      'radial-gradient(ellipse at 50% 40%, #E7D5C7 0%, #DAC2B2 68%, #C4A997 100%)',
                    borderBottom: '10px solid #BD9F8C',
                    boxShadow:
                      '0 28px 46px -18px rgba(58, 61, 58, 0.34), 0 10px 20px -10px rgba(58, 61, 58, 0.2)',
                    transform: 'translateZ(-40px)',
                  }}
                  aria-hidden="true"
                />

                {/* Soft Cast Shadows onto Platform (separated from elements so no clipping) */}
                <div
                  className="absolute left-[156px] bottom-[56px] w-[336px] h-[24px] rounded-full blur-md"
                  style={{ backgroundColor: 'rgba(58, 61, 58, 0.22)', transform: 'translateZ(-24px)' }}
                  aria-hidden="true"
                />
                <div
                  className="absolute left-[26px] bottom-[48px] w-[114px] h-[18px] rounded-full blur-sm"
                  style={{ backgroundColor: 'rgba(58, 61, 58, 0.24)', transform: 'translateZ(-22px)' }}
                  aria-hidden="true"
                />
                <div
                  className="absolute right-[26px] bottom-[34px] w-[166px] h-[22px] rounded-full blur-md"
                  style={{ backgroundColor: 'rgba(58, 61, 58, 0.28)', transform: 'translateZ(-20px)' }}
                  aria-hidden="true"
                />

                {/* 1. LAPTOP (Center-Left, Interactive Pop on Hover) */}
                <div
                  className="hero-float-laptop group absolute left-[162px] top-[52px] w-[326px] cursor-pointer"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <div
                    className={`device-pop device-pop-laptop ${
                      hoveredHeadline === 'owner' ? 'device-highlighted' : ''
                    }`}
                  >
                    {/* Laptop Lid / Screen */}
                    <div
                      className="relative rounded-t-[16px] p-[9px] pb-[10px] transition-shadow duration-300 group-hover:shadow-[0_30px_54px_-12px_rgba(58,61,58,0.48)]"
                      style={{
                        backgroundColor: '#3A3D3A',
                        boxShadow:
                          '0 22px 44px -14px rgba(58, 61, 58, 0.4), inset 0 1px 0 rgba(255,255,255,0.16)',
                      }}
                    >
                      <div
                        className="mx-auto mb-1.5 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: '#707B6D' }}
                      />

                      {/* Screen Display */}
                      <div
                        className="rounded-[9px] p-3.5"
                        style={{
                          backgroundColor: '#FBF8EC',
                          border: '1px solid #DAC2B2',
                        }}
                      >
                        <div
                          className="flex items-center justify-between pb-2 mb-2.5"
                          style={{ borderBottom: '1px solid #DAC2B2' }}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: '#BF897F' }} />
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: '#707B6D' }} />
                            <span className="ml-1 text-[11px] font-bold tracking-tight text-[#3A3D3A]">
                              Owner Dashboard
                            </span>
                          </div>
                          <span
                            className="rounded-full px-2 py-0.5 text-[9px] font-semibold"
                            style={{
                              backgroundColor: 'rgba(112, 123, 109, 0.16)',
                              color: '#3A3D3A',
                            }}
                          >
                            DINOVO
                          </span>
                        </div>

                        {/* 3 Key Metrics */}
                        <div className="grid grid-cols-3 gap-2 mb-2.5">
                          <div
                            className="hero-item-pop rounded-lg px-2 py-1.5"
                            style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
                          >
                            <p className="text-[9px] font-medium text-[#707B6D]">Menu Items</p>
                            <p className="text-sm font-extrabold text-[#3A3D3A] leading-tight mt-0.5">
                              42
                            </p>
                          </div>
                          <div
                            className="hero-item-pop rounded-lg px-2 py-1.5"
                            style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
                          >
                            <p className="text-[9px] font-medium text-[#707B6D]">Table QRs</p>
                            <p className="text-sm font-extrabold text-[#3A3D3A] leading-tight mt-0.5">
                              16
                            </p>
                          </div>
                          <div
                            className="hero-item-pop rounded-lg px-2 py-1.5"
                            style={{
                              backgroundColor: 'rgba(218, 194, 178, 0.45)',
                              border: '1px solid #DAC2B2',
                            }}
                          >
                            <p className="text-[9px] font-medium text-[#707B6D]">Mode</p>
                            <p className="text-[10px] font-bold text-[#3A3D3A] leading-tight mt-1">
                              Manual/Online
                            </p>
                          </div>
                        </div>

                        {/* Short Dish List (fully visible!) */}
                        <div className="space-y-1.5">
                          {DASHBOARD_DISHES.map((dish) => (
                            <div
                              key={dish.name}
                              className="hero-item-pop flex items-center justify-between rounded-lg px-2.5 py-1.5"
                              style={{
                                backgroundColor: '#F7F2E0',
                                border: '1px solid rgba(218, 194, 178, 0.75)',
                              }}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="h-2 w-2 rounded-full shrink-0"
                                  style={{ backgroundColor: '#707B6D' }}
                                />
                                <span className="text-[10px] font-semibold text-[#3A3D3A] truncate">
                                  {dish.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-[9px] font-medium" style={{ color: '#707B6D' }}>
                                  {dish.status}
                                </span>
                                <span className="text-[10px] font-bold text-[#3A3D3A]">
                                  {dish.price}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Seamless 3D Hinge + Sleek Keyboard Base */}
                    <svg
                      viewBox="0 0 358 30"
                      className="block w-[358px] -ml-[16px] h-[30px] drop-shadow-[0_12px_16px_rgba(58,61,58,0.34)]"
                      fill="none"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="laptopDeckGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#4F534F" />
                          <stop offset="100%" stopColor="#353835" />
                        </linearGradient>
                        <linearGradient id="laptopLipGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#5D615D" />
                          <stop offset="45%" stopColor="#3A3D3A" />
                          <stop offset="100%" stopColor="#262826" />
                        </linearGradient>
                      </defs>

                      {/* Recessed Hinge */}
                      <rect x="24" y="0" width="310" height="3" rx="1" fill="#232523" />

                      {/* Tapered Keyboard Deck */}
                      <path
                        d="M16 3H342L358 21H0L16 3Z"
                        fill="url(#laptopDeckGrad)"
                      />

                      {/* Subtle Recessed Keyboard Well */}
                      <path
                        d="M36 5.5H322L329 14H29L36 5.5Z"
                        fill="#262826"
                        opacity="0.85"
                      />
                      {/* Clean Row Highlights inside Keyboard Well */}
                      <line x1="35" y1="8.2" x2="323" y2="8.2" stroke="#454945" strokeWidth="1.2" strokeDasharray="13 3" />
                      <line x1="33" y1="11.2" x2="325" y2="11.2" stroke="#454945" strokeWidth="1.2" strokeDasharray="15 3" />

                      {/* Trackpad */}
                      <path
                        d="M148 15.5H210L212 19.5H146L148 15.5Z"
                        fill="#454945"
                        stroke="#2B2D2B"
                        strokeWidth="0.6"
                      />

                      {/* Seamless Machined Front Lip with Thumb Notch */}
                      <path
                        d="M0 21H358V23.5C358 26.8 355.3 29 351.5 29H6.5C2.7 29 0 26.8 0 23.5V21Z"
                        fill="url(#laptopLipGrad)"
                      />
                      <path
                        d="M156 21H202V22.4C202 23.3 201.3 24 200.4 24H157.6C156.7 24 156 23.3 156 22.4V21Z"
                        fill="#202220"
                      />
                      {/* Top subtle bevel highlight on front edge */}
                      <line x1="1" y1="21" x2="357" y2="21" stroke="rgba(247, 242, 224, 0.18)" strokeWidth="0.7" />
                    </svg>
                  </div>
                </div>

                {/* 2. QR TABLE STAND (Front Left, Interactive Pop on Hover) */}
                <div
                  className="hero-float-stand group absolute left-[22px] bottom-[56px] w-[124px] cursor-pointer"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <div
                    className={`device-pop device-pop-stand ${
                      hoveredHeadline === 'guest' ? 'device-highlighted' : ''
                    }`}
                  >
                    <div
                      className="rounded-2xl p-3 text-center transition-all duration-300 group-hover:border-[#BF897F] group-hover:shadow-[-14px_24px_34px_-10px_rgba(58,61,58,0.42)]"
                      style={{
                        backgroundColor: '#FBF8EC',
                        border: '2px solid #DAC2B2',
                        boxShadow:
                          '-10px 18px 28px -10px rgba(58, 61, 58, 0.34), 0 4px 10px rgba(58, 61, 58, 0.12)',
                      }}
                    >
                      <p className="font-fraunces text-[12px] font-bold text-[#3A3D3A]">Table 04</p>
                      <div
                        className="my-2 mx-auto w-[72px] h-[72px] rounded-xl p-1.5 flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
                        style={{
                          backgroundColor: '#F7F2E0',
                          border: '1px solid #DAC2B2',
                        }}
                      >
                        <svg viewBox="0 0 36 36" className="w-full h-full" aria-hidden="true">
                          <rect x="2" y="2" width="10" height="10" rx="1.5" fill="none" stroke="#3A3D3A" strokeWidth="2.2" />
                          <rect x="5" y="5" width="4" height="4" fill="#3A3D3A" />
                          <rect x="24" y="2" width="10" height="10" rx="1.5" fill="none" stroke="#3A3D3A" strokeWidth="2.2" />
                          <rect x="27" y="5" width="4" height="4" fill="#3A3D3A" />
                          <rect x="2" y="24" width="10" height="10" rx="1.5" fill="none" stroke="#3A3D3A" strokeWidth="2.2" />
                          <rect x="5" y="27" width="4" height="4" fill="#3A3D3A" />
                          <rect x="15" y="3" width="3" height="3" fill="#3A3D3A" />
                          <rect x="19" y="6" width="3" height="3" fill="#3A3D3A" />
                          <rect x="15" y="10" width="3" height="3" fill="#3A3D3A" />
                          <rect x="3" y="15" width="3" height="3" fill="#3A3D3A" />
                          <rect x="9" y="15" width="4" height="3" fill="#3A3D3A" />
                          <rect x="16" y="15" width="5" height="5" rx="1" fill="#BF897F" />
                          <rect x="24" y="15" width="3" height="3" fill="#3A3D3A" />
                          <rect x="30" y="15" width="4" height="4" fill="#3A3D3A" />
                          <rect x="15" y="23" width="3" height="4" fill="#3A3D3A" />
                          <rect x="21" y="22" width="4" height="3" fill="#3A3D3A" />
                          <rect x="28" y="22" width="3" height="5" fill="#3A3D3A" />
                          <rect x="24" y="29" width="4" height="4" fill="#3A3D3A" />
                          <rect x="31" y="29" width="3" height="4" fill="#3A3D3A" />
                          <rect x="15" y="30" width="6" height="3" fill="#3A3D3A" />
                        </svg>
                      </div>
                      <p className="text-[10px] font-semibold" style={{ color: '#707B6D' }}>
                        Scan to order
                      </p>
                    </div>

                    {/* Stand Weighted Base */}
                    <div
                      className="mx-auto w-[92px] h-[11px] -mt-0.5 rounded-b-lg"
                      style={{
                        background: 'linear-gradient(180deg, #3A3D3A 0%, #262826 100%)',
                        boxShadow: '0 8px 14px -4px rgba(58, 61, 58, 0.36)',
                      }}
                    />
                  </div>
                </div>

                {/* 3. SLEEK 9:16 PHONE (Front Right, Interactive Pop on Hover) */}
                <div
                  className="hero-float-phone group absolute right-[26px] bottom-[38px] w-[158px] h-[281px] cursor-pointer"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <div
                    className={`device-pop device-pop-phone relative w-full h-full rounded-[24px] p-[5px] flex transition-shadow duration-300 group-hover:shadow-[20px_32px_50px_-10px_rgba(58,61,58,0.56)] ${
                      hoveredHeadline === 'guest' ? 'device-highlighted' : ''
                    }`}
                    style={{
                      backgroundColor: '#3A3D3A',
                      boxShadow:
                        '16px 26px 40px -12px rgba(58, 61, 58, 0.48), inset 0 1px 1px rgba(255,255,255,0.22)',
                    }}
                  >
                    {/* Side Hardware Button Detail */}
                    <div
                      className="absolute -right-[2px] top-[68px] w-[2.5px] h-9 rounded-r-sm"
                      style={{ backgroundColor: '#555955' }}
                      aria-hidden="true"
                    />

                    {/* 9:16 Inner Display */}
                    <div
                      className="w-full h-full rounded-[19px] px-2.5 pt-2 pb-1.5 flex flex-col justify-between overflow-hidden"
                      style={{ backgroundColor: '#FBF8EC' }}
                    >
                      <div>
                        {/* Dynamic Island / Speaker Pill */}
                        <div
                          className="mx-auto mb-1.5 h-1.5 w-10 rounded-full flex items-center justify-end pr-1"
                          style={{ backgroundColor: '#3A3D3A' }}
                        >
                          <span
                            className="h-[3px] w-[3px] rounded-full"
                            style={{ backgroundColor: '#707B6D' }}
                          />
                        </div>

                        {/* Table Status Pill */}
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[8px] font-bold"
                          style={{
                            backgroundColor: 'rgba(112, 123, 109, 0.16)',
                            color: '#707B6D',
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: '#707B6D' }}
                          />
                          Table 4 detected
                        </span>

                        <p className="font-fraunces text-[12.5px] font-bold text-[#3A3D3A] mt-1 leading-tight">
                          Saffron Courtyard
                        </p>
                        <p className="text-[8px] mt-0.5" style={{ color: '#707B6D' }}>
                          Dine-in Digital Menu
                        </p>

                        {/* Category Chips */}
                        <div className="flex items-center gap-1 mt-1.5">
                          <span
                            className="rounded-full px-2 py-0.5 text-[7px] font-semibold"
                            style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                          >
                            All
                          </span>
                          <span
                            className="rounded-full px-1.5 py-0.5 text-[7px] font-semibold"
                            style={{ backgroundColor: '#F7F2E0', color: '#707B6D', border: '1px solid #DAC2B2' }}
                          >
                            Starters
                          </span>
                          <span
                            className="rounded-full px-1.5 py-0.5 text-[7px] font-semibold"
                            style={{ backgroundColor: '#F7F2E0', color: '#707B6D', border: '1px solid #DAC2B2' }}
                          >
                            Mains
                          </span>
                        </div>

                        {/* Menu Items */}
                        <div className="mt-1.5 space-y-1.5">
                          {PHONE_ITEMS.map((item) => (
                            <div
                              key={item.name}
                              className="hero-item-pop flex items-center justify-between rounded-lg px-2 py-1"
                              style={{
                                backgroundColor: '#F7F2E0',
                                border: '1px solid #DAC2B2',
                              }}
                            >
                              <div className="min-w-0 pr-1">
                                <p className="text-[9.5px] font-bold text-[#3A3D3A] truncate leading-tight">
                                  {item.name}
                                </p>
                                <p className="text-[7.5px] mt-0.5 leading-none" style={{ color: '#707B6D' }}>
                                  {item.tag}
                                </p>
                              </div>
                              <span className="text-[9.5px] font-extrabold text-[#3A3D3A] shrink-0">
                                {item.price}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Bottom CTA + Home Indicator */}
                      <div className="pt-1 space-y-1.5">
                        <div
                          className="w-full rounded-full py-1.5 text-center text-[9.5px] font-bold shadow-sm transition-transform duration-200 group-hover:scale-[1.03]"
                          style={{
                            backgroundColor: '#3A3D3A',
                            color: '#F7F2E0',
                          }}
                        >
                          View order
                        </div>
                        <div
                          className="mx-auto w-10 h-1 rounded-full"
                          style={{ backgroundColor: '#DAC2B2' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
