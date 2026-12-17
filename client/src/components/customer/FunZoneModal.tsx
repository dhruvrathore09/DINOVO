import { useEffect, useRef, useState } from 'react';
import { Camera, Download, Gamepad2, RotateCcw, Sparkles, X } from 'lucide-react';

interface FunZoneModalProps {
  restaurantName: string;
  onClose: () => void;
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

type FilterMode = 'none' | 'warm' | 'sepia' | 'noir' | 'mauve';

export function FunZoneModal({ restaurantName, onClose }: FunZoneModalProps) {
  const [tab, setTab] = useState<'game' | 'camera'>('game');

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
            warm: 'saturate(1.35) contrast(1.06) sepia(0.18)',
            sepia: 'sepia(0.85) contrast(1.08)',
            noir: 'grayscale(1) contrast(1.25)',
            mauve: 'hue-rotate(-18deg) saturate(1.3) brightness(1.05)',
          };

          ctx.filter = cssFilterMap[filterMode];
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          ctx.filter = 'none';

          if (showFrameOverlay) {
            ctx.fillStyle = 'rgba(58, 61, 58, 0.82)';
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
    link.download = `dinovo-moment.png`;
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
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(58, 61, 58, 0.56)' }}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#FBF8EC] p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
        style={{ border: '1px solid var(--dinovo-border)' }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--dinovo-navy)' }}>
            <Sparkles className="h-4 w-4" />
            Fun Zone
          </h2>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1 cursor-pointer"
            aria-label="Close Fun Zone"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setTab('game');
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: tab === 'game' ? 'var(--dinovo-navy)' : 'var(--dinovo-surface)',
              color: tab === 'game' ? '#F7F2E0' : 'var(--dinovo-navy)',
            }}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            Mini-Game
          </button>
          <button
            type="button"
            onClick={() => setTab('camera')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: tab === 'camera' ? 'var(--dinovo-navy)' : 'var(--dinovo-surface)',
              color: tab === 'camera' ? '#F7F2E0' : 'var(--dinovo-navy)',
            }}
          >
            <Camera className="h-3.5 w-3.5" />
            Camera Filters
          </button>
        </div>

        {tab === 'game' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span style={{ color: 'var(--dinovo-slate-blue)' }}>
                Match all 6 dish pairs while you wait! · Moves: <strong>{moves}</strong>
              </span>
              <button
                type="button"
                onClick={resetGame}
                className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>

            {allMatched && (
              <div
                className="rounded-xl p-3 text-xs font-bold text-center"
                style={{
                  backgroundColor: 'rgba(112, 123, 109, 0.2)',
                  color: 'var(--dinovo-navy)',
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
                    className="h-16 rounded-xl text-xs font-bold cursor-pointer transition"
                    style={{
                      backgroundColor: card.matched
                        ? 'rgba(112, 123, 109, 0.28)'
                        : revealed
                        ? 'rgba(191, 137, 127, 0.35)'
                        : 'var(--dinovo-navy)',
                      color: revealed ? 'var(--dinovo-navy)' : '#F7F2E0',
                      border: '1px solid var(--dinovo-border)',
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
                style={{ backgroundColor: 'var(--dinovo-surface)' }}
              >
                <Camera className="h-8 w-8 mx-auto" style={{ color: 'var(--dinovo-navy)' }} />
                <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  Camera access is only requested when you tap below. Try fun dining filters and
                  save a snapshot!
                </p>
                {cameraError && (
                  <p className="text-xs font-semibold" style={{ color: 'var(--dinovo-navy)' }}>
                    {cameraError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void handleEnableCamera()}
                  className="rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                  style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
                >
                  Enable Camera Filters
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <canvas
                  ref={canvasRef}
                  className="w-full rounded-2xl bg-black aspect-[4/3] object-cover"
                />

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['warm', 'Warm Bistro'],
                      ['mauve', 'Mauve Glow'],
                      ['sepia', 'Retro'],
                      ['noir', 'Noir'],
                      ['none', 'Natural'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setFilterMode(mode)}
                      className="rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer"
                      style={{
                        backgroundColor:
                          filterMode === mode ? 'var(--dinovo-navy)' : 'var(--dinovo-surface)',
                        color: filterMode === mode ? '#F7F2E0' : 'var(--dinovo-navy)',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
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
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    >
                      Stop
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSnap}
                      className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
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
    </div>
  );
}
