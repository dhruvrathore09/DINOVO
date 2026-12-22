import { useState, type ChangeEvent } from 'react';
import {
  Camera,
  Check,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ApiError } from '../services/api';
import { menuService } from '../services/menuService';

interface ExtractedItemDraft {
  name: string;
  description: string;
  price: string;
  isVeg: boolean;
}

interface ExtractedCategoryDraft {
  name: string;
  items: ExtractedItemDraft[];
}

interface AiMenuExtractorModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (message: string) => Promise<void> | void;
}

const SAMPLE_MENU_TEXT = `Starters
Paneer Tikka - ₹260 (Char-grilled cottage cheese cubes)
Crispy Veg Spring Rolls - 190

Main Course
Dal Makhani - ₹290
Butter Chicken - 350 [Non-Veg]

Drinks
Masala Chai - ₹80`;

async function compressImageToJpeg(file: File): Promise<{ base64: string; previewUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable in this browser.');
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    return { base64: dataUrl, previewUrl: dataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function AiMenuExtractorModal({
  open,
  onClose,
  onImported,
}: AiMenuExtractorModalProps) {
  const [mode, setMode] = useState<'photo' | 'text'>('photo');
  const [imageBase64, setImageBase64] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [sourceInfo, setSourceInfo] = useState('');
  const [draftCategories, setDraftCategories] = useState<ExtractedCategoryDraft[] | null>(null);

  if (!open) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const { base64, previewUrl: url } = await compressImageToJpeg(file);
      setImageBase64(base64);
      setPreviewUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const handleExtract = async () => {
    setError('');
    setSourceInfo('');

    if (mode === 'photo' && !imageBase64) {
      setError('Select a photo of your paper menu first.');
      return;
    }
    if (mode === 'text' && rawText.trim().length < 3) {
      setError('Paste your menu text (or click Load Sample) to extract.');
      return;
    }

    setExtracting(true);
    try {
      const res = await menuService.aiExtractMenu(
        mode === 'photo'
          ? { imageBase64, mimeType: 'image/jpeg' }
          : { rawText }
      );
      setDraftCategories(
        res.categories.map((cat) => ({
          name: cat.name,
          items: cat.items.map((it) => ({
            name: it.name,
            description: it.description ?? '',
            price: String(it.price),
            isVeg: it.isVeg,
          })),
        }))
      );
      setSourceInfo(
        res.source === 'gemini-flash'
          ? `Extracted via free Gemini (${res.model})`
          : res.source === 'ocr-parser'
            ? 'Extracted from photo via local OCR'
            : 'Extracted via Smart Menu Parser'
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.details?.[0]?.message || err.message
          : 'Extraction failed. Please try again.'
      );
    } finally {
      setExtracting(false);
    }
  };

  const updateCategoryName = (catIdx: number, name: string) => {
    setDraftCategories((prev) =>
      prev ? prev.map((c, idx) => (idx === catIdx ? { ...c, name } : c)) : prev
    );
  };

  const updateItemField = (
    catIdx: number,
    itemIdx: number,
    patch: Partial<ExtractedItemDraft>
  ) => {
    setDraftCategories((prev) =>
      prev
        ? prev.map((c, cIdx) =>
            cIdx === catIdx
              ? {
                  ...c,
                  items: c.items.map((it, iIdx) =>
                    iIdx === itemIdx ? { ...it, ...patch } : it
                  ),
                }
              : c
          )
        : prev
    );
  };

  const removeItem = (catIdx: number, itemIdx: number) => {
    setDraftCategories((prev) =>
      prev
        ? prev
            .map((c, cIdx) =>
              cIdx === catIdx
                ? { ...c, items: c.items.filter((_, iIdx) => iIdx !== itemIdx) }
                : c
            )
            .filter((c) => c.items.length > 0)
        : prev
    );
  };

  const totalDishes =
    draftCategories?.reduce((sum, c) => sum + c.items.length, 0) ?? 0;

  const handleImport = async () => {
    if (!draftCategories || draftCategories.length === 0) return;
    setError('');
    setImporting(true);
    try {
      const payload = draftCategories
        .map((c) => ({
          name: c.name.trim(),
          items: c.items
            .filter((it) => it.name.trim().length > 0)
            .map((it) => ({
              name: it.name.trim(),
              description: it.description.trim() || null,
              price: Math.max(0, Number(it.price) || 0),
              isVeg: it.isVeg,
            })),
        }))
        .filter((c) => c.name.length > 0 && c.items.length > 0);

      const res = await menuService.aiImportMenu(payload);
      await onImported(res.message);
      setDraftCategories(null);
      setImageBase64('');
      setPreviewUrl('');
      setRawText('');
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to import extracted items.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(58, 61, 58, 0.55)', backdropFilter: 'blur(4px)' }}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FBF8EC] p-6 sm:p-7 space-y-5"
        style={{ border: '1.5px solid #DAC2B2', color: '#3A3D3A' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold bg-[#BF897F]/20 text-[#3A3D3A]">
              <Sparkles className="h-3 w-3 text-[#BF897F]" />
              AI Paper Menu → QR Menu
            </div>
            <h2 className="mt-2 font-fraunces text-xl sm:text-2xl font-semibold">
              Extract Categories &amp; Dishes Automatically
            </h2>
            <p className="text-xs mt-1" style={{ color: '#707B6D' }}>
              Upload a photo of your paper menu or paste menu text to populate your QR menu in
              seconds.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI extraction modal"
            className="rounded-full p-2 hover:bg-[#DAC2B2]/35 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl px-4 py-3 text-xs font-medium"
            style={{
              backgroundColor: 'rgba(191, 137, 127, 0.22)',
              border: '1px solid rgba(191, 137, 127, 0.55)',
              color: '#3A3D3A',
            }}
          >
            {error}
          </div>
        )}

        {!draftCategories ? (
          <div className="space-y-4">
            {/* Mode Switcher */}
            <div
              className="grid grid-cols-2 gap-2 rounded-2xl p-1.5"
              style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
            >
              <button
                type="button"
                onClick={() => {
                  setMode('photo');
                  setError('');
                }}
                className="rounded-xl py-2 px-3 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                style={{
                  backgroundColor: mode === 'photo' ? '#3A3D3A' : 'transparent',
                  color: mode === 'photo' ? '#F7F2E0' : '#3A3D3A',
                }}
              >
                <Camera className="h-3.5 w-3.5" />
                Upload Paper Menu Photo
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('text');
                  setError('');
                }}
                className="rounded-xl py-2 px-3 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                style={{
                  backgroundColor: mode === 'text' ? '#3A3D3A' : 'transparent',
                  color: mode === 'text' ? '#F7F2E0' : '#3A3D3A',
                }}
              >
                <FileText className="h-3.5 w-3.5" />
                Paste Menu Text
              </button>
            </div>

            {mode === 'photo' ? (
              <div className="space-y-3">
                <label
                  className="flex flex-col items-center justify-center rounded-2xl p-6 text-center cursor-pointer transition hover:bg-[#F7F2E0]"
                  style={{ border: '1.5px dashed #BF897F', backgroundColor: '#F7F2E0' }}
                >
                  <Upload className="h-7 w-7 mb-2 text-[#BF897F]" />
                  <p className="text-xs font-semibold text-[#3A3D3A]">
                    {previewUrl ? 'Change paper menu photo' : 'Click to upload paper menu image'}
                  </p>
                  <p className="text-[11px] mt-1" style={{ color: '#707B6D' }}>
                    Supports JPG, PNG, WebP · Auto-reads menu photos with zero API key needed
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                {previewUrl && (
                  <div
                    className="rounded-2xl p-3 flex items-center justify-center"
                    style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
                  >
                    <img
                      src={previewUrl}
                      alt="Uploaded menu preview"
                      className="max-h-56 rounded-xl object-contain"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#3A3D3A]">
                    Paste Categories, Dish Names &amp; Prices
                  </label>
                  <button
                    type="button"
                    onClick={() => setRawText(SAMPLE_MENU_TEXT)}
                    className="text-xs font-semibold underline cursor-pointer text-[#707B6D]"
                  >
                    Load Sample Menu
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder={SAMPLE_MENU_TEXT}
                  className="w-full rounded-2xl p-3.5 text-xs bg-[#F7F2E0] font-mono"
                  style={{ border: '1px solid #DAC2B2' }}
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
                style={{ border: '1px solid #DAC2B2' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={extracting}
                onClick={handleExtract}
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
              >
                {extracting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Extracting...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-[#BF897F]" />
                    Extract Menu Items
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold" style={{ color: '#707B6D' }}>
                {sourceInfo} · Review &amp; edit before importing ({totalDishes} dishes)
              </p>
              <button
                type="button"
                onClick={() => setDraftCategories(null)}
                className="text-xs font-semibold underline cursor-pointer text-[#3A3D3A]"
              >
                Re-scan / Edit Source
              </button>
            </div>

            <div className="space-y-4 max-h-[48vh] overflow-y-auto pr-1">
              {draftCategories.map((cat, catIdx) => (
                <div
                  key={`${catIdx}-${cat.items.length}`}
                  className="rounded-2xl p-4 space-y-3"
                  style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
                >
                  <input
                    type="text"
                    value={cat.name}
                    onChange={(e) => updateCategoryName(catIdx, e.target.value)}
                    aria-label="Category name"
                    className="w-full sm:w-64 rounded-xl px-3 py-1.5 text-sm font-bold bg-[#FBF8EC]"
                    style={{ border: '1px solid #DAC2B2' }}
                  />

                  <div className="space-y-2">
                    {cat.items.map((item, itemIdx) => (
                      <div
                        key={itemIdx}
                        className="rounded-xl p-2.5 bg-[#FBF8EC] grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                        style={{ border: '1px solid #DAC2B2' }}
                      >
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) =>
                            updateItemField(catIdx, itemIdx, { name: e.target.value })
                          }
                          placeholder="Dish name"
                          className="sm:col-span-4 rounded-lg px-2.5 py-1.5 text-xs bg-[#F7F2E0]"
                          style={{ border: '1px solid #DAC2B2' }}
                        />
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) =>
                            updateItemField(catIdx, itemIdx, { description: e.target.value })
                          }
                          placeholder="Description (optional)"
                          className="sm:col-span-4 rounded-lg px-2.5 py-1.5 text-xs bg-[#F7F2E0]"
                          style={{ border: '1px solid #DAC2B2' }}
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.price}
                          onChange={(e) =>
                            updateItemField(catIdx, itemIdx, { price: e.target.value })
                          }
                          className="sm:col-span-2 rounded-lg px-2.5 py-1.5 text-xs bg-[#F7F2E0]"
                          style={{ border: '1px solid #DAC2B2' }}
                        />
                        <div className="sm:col-span-2 flex items-center justify-between gap-1">
                          <label className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.isVeg}
                              onChange={(e) =>
                                updateItemField(catIdx, itemIdx, { isVeg: e.target.checked })
                              }
                            />
                            Veg
                          </label>
                          <button
                            type="button"
                            onClick={() => removeItem(catIdx, itemIdx)}
                            aria-label="Remove extracted dish"
                            className="p-1.5 rounded-lg hover:bg-[#BF897F]/20 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
                style={{ border: '1px solid #DAC2B2' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importing || totalDishes === 0}
                onClick={handleImport}
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
              >
                <Check className="h-3.5 w-3.5 text-[#BF897F]" />
                {importing
                  ? 'Importing to QR Menu...'
                  : `Import ${totalDishes} Dish${totalDishes === 1 ? '' : 'es'} to Menu`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
