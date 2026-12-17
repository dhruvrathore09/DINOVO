import { useEffect, useRef, useState } from 'react';
import { Camera, Download, Gamepad2, RotateCcw } from 'lucide-react';

interface FunZoneWidgetProps {
  restaurantName: string;
  stopSignal?: number;
  initialTab?: 'game' | 'camera';
}

const FOOD_PAIRS = ['Chai', 'Tikka', 'Naan', 'Dosa', 'Lassi', 'Kulfi'];

interface MemoryCard {
  id: number;
  label: string;
  matched: boolean;
}

function createShuffledDeck(): MemoryCard[] {
  const doubled = [...FOOD_PAIRS, ...FOOD_PAIRS];
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled.map((label, idx) => ({ id: idx, label, matched: false }));
}

type FilterMode = 'none' | 'warm' | 'sepia' | 'noir' | 'salmon';

export function FunZoneWidget({
  restaurantName,
  stopSignal = 0,
  initialTab = 'game',
}: FunZoneWidgetProps) {
  const [tab, setTab] = useState<'game' | 'camera'>(initialTab);

  // Mini-Game State
  const [cards, setCards] = useState<MemoryCard[]>(() => createShuffledDeck());
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  // Camera Filter State (Camera requested ONLY when user clicks Enable Camera)
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('warm');
  const [showFrameOverlay, setShowFrameOverlay] = useState(true);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (stopSignal > 0) {
      stopCamera();
    }
  }, [stopSignal]);

  useEffect(() => {
    if (!cameraActive) return;

    const drawFrame = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState >= 2) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          canvas.width = video.videoWidth || 480;
          canvas.height = video.videoHeight || 360;

          const cssFilterMap: Record<FilterMode, string> = {
            none: 'none',
            warm: 'saturate(1.32) contrast(1.06) sepia(0.22)',
            sepia: 'sepia(0.85) contrast(1.08)',
            noir: 'grayscale(1) contrast(1.25)',
            salmon: 'sepia(0.32) hue-rotate(-16deg) saturate(1.35) brightness(1.04)',
          };

          ctx.filter = cssFilterMap[filterMode];
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          ctx.filter = 'none';

          if (showFrameOverlay) {
            ctx.fillStyle = 'rgba(58, 61, 58, 0.85)';
            ctx.fillRect(16, canvas.height - 54, canvas.width - 32, 38);
            ctx.fillStyle = '#F7F2E0';
            ctx.font = 'bold 15px system-ui, sans-serif';
            ctx.fillText(`DINOVO · ${restaurantName}`, 28, canvas.height - 30);
          }
        }
      }
      rafRef.current = requestAnimationFrame(drawFrame);
    };

    rafRef.current = requestAnimationFrame(drawFrame);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [cameraActive, filterMode, showFrameOverlay, restaurantName]);

  const handleEnableCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError('Camera permission was declined or no camera was detected.');
    }
  };

  const handleDownloadSnap = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dinovo-moment.png';
    link.click();
  };

  const handleCardFlip = (cardId: number) => {
    if (locked) return;
    const target = cards.find((c) => c.id === cardId);
    if (!target || target.matched || flippedIds.includes(cardId)) return;

    const nextFlipped = [...flippedIds, cardId];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [firstId, secondId] = nextFlipped;
      const first = cards.find((c) => c.id === firstId)!;
      const second = cards.find((c) => c.id === secondId)!;

      if (first.label === second.label) {
        setCards((prev) =>
          prev.map((c) =>
            c.id === firstId || c.id === secondId ? { ...c, matched: true } : c
          )
        );
        setFlippedIds([]);
      } else {
        setLocked(true);
        setTimeout(() => {
          setFlippedIds([]);
          setLocked(false);
        }, 650);
      }
    }
  };

  const resetGame = () => {
    setCards(createShuffledDeck());
    setFlippedIds([]);
    setMoves(0);
    setLocked(false);
  };

  const allMatched = cards.every((c) => c.matched);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            setTab('game');
          }}
          className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold cursor-pointer"
          style={{
            backgroundColor: tab === 'game' ? '#3A3D3A' : '#F7F2E0',
            color: tab === 'game' ? '#F7F2E0' : '#3A3D3A',
            border: tab === 'game' ? '1px solid #3A3D3A' : '1px solid #DAC2B2',
          }}
        >
          <Gamepad2 className="h-3.5 w-3.5" />
          Dish Match Game
        </button>
        <button
          type="button"
          onClick={() => setTab('camera')}
          className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold cursor-pointer"
          style={{
            backgroundColor: tab === 'camera' ? '#3A3D3A' : '#F7F2E0',
            color: tab === 'camera' ? '#F7F2E0' : '#3A3D3A',
            border: tab === 'camera' ? '1px solid #3A3D3A' : '1px solid #DAC2B2',
          }}
        >
          <Camera className="h-3.5 w-3.5" />
          Camera Filters
        </button>
      </div>

      {tab === 'game' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span style={{ color: '#707B6D' }}>
              Match all 6 dish pairs while you wait · Moves:{' '}
              <strong className="text-[#3A3D3A]">{moves}</strong>
            </span>
            <button
              type="button"
              onClick={resetGame}
              className="inline-flex items-center gap-1 min-h-[36px] px-2 font-semibold underline cursor-pointer text-[#3A3D3A]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          {allMatched && (
            <div
              className="rounded-2xl p-3 text-xs font-bold text-center"
              style={{
                backgroundColor: 'rgba(112, 123, 109, 0.18)',
                border: '1px solid #707B6D',
                color: '#3A3D3A',
              }}
            >
              Nice! All pairs matched in {moves} moves.
            </div>
          )}

          <div className="grid grid-cols-4 gap-2">
            {cards.map((card) => {
              const revealed = card.matched || flippedIds.includes(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleCardFlip(card.id)}
                  className="h-14 sm:h-16 rounded-2xl text-xs font-bold cursor-pointer transition-transform active:scale-95"
                  style={{
                    backgroundColor: card.matched
                      ? 'rgba(112, 123, 109, 0.24)'
                      : revealed
                      ? 'rgba(191, 137, 127, 0.32)'
                      : '#3A3D3A',
                    color: revealed ? '#3A3D3A' : '#F7F2E0',
                    border: card.matched
                      ? '1.5px solid #707B6D'
                      : '1px solid #DAC2B2',
                  }}
                >
                  {revealed ? card.label : '?'}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <video ref={videoRef} playsInline muted className="hidden" />

          {!cameraActive ? (
            <div
              className="rounded-2xl p-6 text-center space-y-3"
              style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
            >
              <Camera className="h-8 w-8 mx-auto" style={{ color: '#707B6D' }} />
              <p className="text-xs leading-relaxed" style={{ color: '#707B6D' }}>
                Camera access is only requested when you tap below. Try warm bistro filters and
                save a dining moment!
              </p>
              {cameraError && (
                <p className="text-xs font-semibold" style={{ color: '#BF897F' }}>
                  {cameraError}
                </p>
              )}
              <button
                type="button"
                onClick={() => void handleEnableCamera()}
                className="min-h-[44px] rounded-full px-5 py-2 text-xs font-bold cursor-pointer hover:opacity-90"
                style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
              >
                Enable Camera Filters
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <canvas
                ref={canvasRef}
                className="w-full rounded-2xl bg-[#3A3D3A] aspect-[4/3] object-cover"
                style={{ border: '1px solid #DAC2B2' }}
              />

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['warm', 'Warm Bistro'],
                    ['salmon', 'Salmon Glow'],
                    ['sepia', 'Retro'],
                    ['noir', 'Noir'],
                    ['none', 'Natural'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFilterMode(mode)}
                    className="min-h-[38px] rounded-full px-3.5 py-1 text-[11px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: filterMode === mode ? '#3A3D3A' : '#F7F2E0',
                      color: filterMode === mode ? '#F7F2E0' : '#3A3D3A',
                      border: '1px solid #DAC2B2',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer text-[#3A3D3A]">
                  <input
                    type="checkbox"
                    checked={showFrameOverlay}
                    onChange={(e) => setShowFrameOverlay(e.target.checked)}
                  />
                  Restaurant Sticker
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="min-h-[40px] rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{ border: '1px solid #DAC2B2', color: '#3A3D3A' }}
                  >
                    Stop
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSnap}
                    className="min-h-[40px] inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: '#BF897F', color: '#F7F2E0' }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Save Photo
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
