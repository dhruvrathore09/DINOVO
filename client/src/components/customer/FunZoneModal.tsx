import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { FunZoneWidget } from './FunZoneWidget';

interface FunZoneModalProps {
  restaurantName: string;
  initialTab?: 'game' | 'camera';
  onClose: () => void;
}

export function FunZoneModal({
  restaurantName,
  initialTab = 'game',
  onClose,
}: FunZoneModalProps) {
  const [stopSignal, setStopSignal] = useState(0);

  const handleClose = () => {
    setStopSignal((s) => s + 1);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(58, 61, 58, 0.56)', backdropFilter: 'blur(4px)' }}
    >
      <div
        className="w-full max-w-md min-w-0 rounded-3xl bg-[#FBF8EC] p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden no-scrollbar"
        style={{ border: '1px solid #DAC2B2' }}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-fraunces text-xl font-semibold flex items-center gap-2 text-[#3A3D3A]">
            <Sparkles className="h-4 w-4" style={{ color: '#BF897F' }} />
            Fun Zone
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-full cursor-pointer hover:bg-[#DAC2B2]/35 text-[#3A3D3A]"
            aria-label="Close Fun Zone"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <FunZoneWidget
          restaurantName={restaurantName}
          stopSignal={stopSignal}
          initialTab={initialTab}
        />
      </div>
    </div>
  );
}
