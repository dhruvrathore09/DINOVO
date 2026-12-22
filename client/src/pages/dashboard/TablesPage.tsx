import { useEffect, useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Copy,
  Download,
  ExternalLink,
  FileDown,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { ApiError } from '../../services/api';
import { ProLockGate } from '../../components/ProLockGate';
import { useAuth } from '../../context/AuthContext';
import { FREE_MAX_TABLES, isProRestaurant } from '../../lib/plan';
import {
  tableService,
  type TableQrRecord,
  type TablesListResponse,
} from '../../services/tableService';

function openPrintWindow(restaurantName: string, title: string, url: string, containerId: string) {
  const svgEl = document.getElementById(containerId)?.querySelector('svg');
  if (!svgEl) return;
  const printWin = window.open('', '_blank', 'width=480,height=640');
  if (!printWin) return;
  const serializedSvg = new XMLSerializer().serializeToString(svgEl);
  printWin.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>${restaurantName} — ${title}</title>
        <style>
          body { font-family: system-ui, sans-serif; text-align: center; padding: 36px 24px; color: #3A3D3A; }
          .card { border: 2px solid #3A3D3A; border-radius: 16px; padding: 28px; display: inline-block; }
          h1 { margin: 0 0 6px; font-size: 22px; }
          h2 { margin: 0 0 20px; font-size: 16px; color: #707B6D; }
          p { margin: 16px 0 0; font-size: 12px; color: #707B6D; word-break: break-all; max-width: 320px; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1>${restaurantName}</h1>
          <h2>${title}</h2>
          <div>${serializedSvg}</div>
          <p>Scan with your phone camera to open the digital menu</p>
        </div>
        <script>window.onload = () => { window.print(); };</script>
      </body>
    </html>
  `);
  printWin.document.close();
}

export function TablesPage() {
  const { restaurant: authRestaurant } = useAuth();
  const [data, setData] = useState<TablesListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [newName, setNewName] = useState('');
  const [newCapacity, setNewCapacity] = useState('4');
  const [creating, setCreating] = useState(false);

  const [editingTable, setEditingTable] = useState<TableQrRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editCapacity, setEditCapacity] = useState('4');
  const [editStatus, setEditStatus] = useState<'AVAILABLE' | 'OCCUPIED'>('AVAILABLE');
  const [savingEdit, setSavingEdit] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await tableService.listTables();
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load tables.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setCreating(true);
    try {
      const res = await tableService.createTable({
        tableName: newName.trim(),
        capacity: Number(newCapacity) || 4,
      });
      setNewName('');
      setNewCapacity('4');
      setFeedback(res.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.details?.[0]?.message || err.message : 'Failed to create table.');
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (table: TableQrRecord) => {
    setEditingTable(table);
    setEditName(table.tableName);
    setEditCapacity(String(table.capacity));
    setEditStatus(table.status);
    setError('');
    setFeedback('');
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTable) return;
    setError('');
    setFeedback('');
    setSavingEdit(true);
    try {
      const res = await tableService.updateTable(editingTable.id, {
        tableName: editName.trim(),
        capacity: Number(editCapacity) || 4,
        status: editStatus,
      });
      setEditingTable(null);
      setFeedback(res.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update table.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleRegenerate = async (table: TableQrRecord) => {
    if (
      !window.confirm(
        `Regenerate QR code for "${table.tableName}"? The previous printed QR code will stop working immediately.`
      )
    ) {
      return;
    }
    setError('');
    setFeedback('');
    try {
      const res = await tableService.regenerateQr(table.id);
      setFeedback(res.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to regenerate QR.');
    }
  };

  const handleDeactivate = async (table: TableQrRecord) => {
    if (
      !window.confirm(
        `Deactivate "${table.tableName}"? Its QR code will be revoked and will no longer identify this table.`
      )
    ) {
      return;
    }
    setError('');
    setFeedback('');
    try {
      const res = await tableService.deactivateTable(table.id);
      setFeedback(res.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to deactivate table.');
    }
  };

  const handleToggleGeneral = async () => {
    if (!data) return;
    setError('');
    setFeedback('');
    try {
      const res = await tableService.toggleGeneralQr(!data.restaurant.generalQrEnabled);
      setFeedback(res.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update General QR setting.');
    }
  };

  const handleCopy = async (url: string, label: string) => {
    await navigator.clipboard.writeText(url);
    setFeedback(`Copied link for ${label}.`);
  };

  if (loading) {
    return (
      <p className="text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
        Loading Table &amp; QR Management...
      </p>
    );
  }

  if (!data) {
    return (
      <div
        role="alert"
        className="rounded-xl bg-[#FBF8EC] p-6 space-y-3"
        style={{ border: '1px solid var(--dinovo-border)', color: 'var(--dinovo-navy)' }}
      >
        <p className="text-sm font-semibold">
          {error || 'Unable to load Table & QR Management.'}
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
          style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const { restaurant, tables } = data;
  const activeCount = tables.filter((t) => t.isActive).length;
  const isPro = data.planTier ? data.planTier === 'PRO' : isProRestaurant(authRestaurant);
  const maxTables = data.maxTables ?? (isPro ? null : FREE_MAX_TABLES);
  const reachedFreeLimit = !isPro && maxTables !== null && tables.length >= maxTables;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            Table Management &amp; QR Codes
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
            One unique QR code per table ({activeCount} active
            {!isPro && maxTables !== null ? ` · ${tables.length}/${maxTables} on Free plan` : ''}).
            Works for both Manual Waiter and Online Ordering modes without reprinting.
          </p>
        </div>

        <button
          type="button"
          disabled={activeCount === 0 && !restaurant.generalQrEnabled}
          onClick={() => tableService.downloadAllPdf(restaurant.slug)}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50 self-start sm:self-auto"
          style={{
            backgroundColor: 'var(--dinovo-navy)',
            color: '#F7F2E0',
          }}
        >
          <FileDown className="h-4 w-4" />
          Download All QRs (PDF)
        </button>
      </div>

      {feedback && (
        <div
          className="rounded-xl px-4 py-3 text-sm"
          style={{
            backgroundColor: 'rgba(112, 123, 109, 0.16)',
            border: '1px solid var(--dinovo-powder-blue)',
            color: 'var(--dinovo-navy)',
          }}
        >
          {feedback}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl px-4 py-3 text-sm"
          style={{
            backgroundColor: 'rgba(191, 137, 127, 0.22)',
            border: '1px solid rgba(191, 137, 127, 0.55)',
            color: 'var(--dinovo-navy)',
          }}
        >
          {error}
        </div>
      )}

      {/* Add New Table */}
      <form
        onSubmit={handleCreate}
        className="rounded-xl bg-[#FBF8EC] p-5 flex flex-col sm:flex-row sm:items-end gap-4"
        style={{ border: '1px solid var(--dinovo-border)' }}
      >
        <div className="flex-1">
          <label className="block text-xs font-medium mb-1">Table Name / Number</label>
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Table 1 or Patio 2"
            className="w-full rounded-xl px-3 py-2 text-sm"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          />
        </div>
        <div className="w-full sm:w-32">
          <label className="block text-xs font-medium mb-1">Seats</label>
          <input
            type="number"
            min={1}
            max={50}
            value={newCapacity}
            onChange={(e) => setNewCapacity(e.target.value)}
            className="w-full rounded-xl px-3 py-2 text-sm"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          />
        </div>
        <button
          type="submit"
          disabled={creating || reachedFreeLimit}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
          style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
        >
          <Plus className="h-4 w-4" />
          {creating
            ? 'Generating QR...'
            : reachedFreeLimit
              ? `Free Limit Reached (${maxTables}/${maxTables})`
              : 'Add Table + Generate QR'}
        </button>
      </form>

      {reachedFreeLimit && (
        <ProLockGate
          compact
          title="Free Plan Table Limit Reached (8 Tables)"
          description="Your General Restaurant QR and existing 8 table QR codes remain active. Upgrade to Dinovo Pro to generate unlimited table QR stands across your entire dining space."
        />
      )}

      {/* Edit Modal */}
      {editingTable && (
        <form
          onSubmit={handleSaveEdit}
          className="rounded-xl bg-[#FBF8EC] p-5 space-y-4"
          style={{ border: '2px solid var(--dinovo-navy)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
              Edit Table: {editingTable.tableName} (Preserves Existing QR)
            </h2>
            <button
              type="button"
              onClick={() => setEditingTable(null)}
              className="text-xs underline cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Table Name</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl px-3 py-2 text-sm"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Capacity</label>
              <input
                type="number"
                min={1}
                max={50}
                value={editCapacity}
                onChange={(e) => setEditCapacity(e.target.value)}
                className="w-full rounded-xl px-3 py-2 text-sm"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Table Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as 'AVAILABLE' | 'OCCUPIED')}
                className="w-full rounded-xl px-3 py-2 text-sm bg-[#FBF8EC]"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="OCCUPIED">OCCUPIED</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingEdit}
            className="rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
          >
            {savingEdit ? 'Saving...' : 'Save Table Changes'}
          </button>
        </form>
      )}

      {/* Optional General Restaurant QR */}
      <div
        className="rounded-xl bg-[#FBF8EC] p-5 flex flex-col md:flex-row md:items-center justify-between gap-5"
        style={{ border: '1px solid var(--dinovo-border)' }}
      >
        <div className="flex items-start gap-4">
          <div
            id="general-qr-svg"
            className="p-2.5 rounded-xl bg-[#FBF8EC] shrink-0"
            style={{ border: '1px solid var(--dinovo-border)' }}
          >
            <QRCodeSVG value={restaurant.generalQrUrl} size={96} fgColor="#3A3D3A" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                General Restaurant QR Code (Optional)
              </h2>
              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                style={{
                  backgroundColor: restaurant.generalQrEnabled
                    ? 'rgba(112, 123, 109, 0.18)'
                    : 'rgba(191, 137, 127, 0.22)',
                  color: 'var(--dinovo-navy)',
                }}
              >
                {restaurant.generalQrEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
            <p className="text-xs mt-1 max-w-xl" style={{ color: 'var(--dinovo-slate-blue)' }}>
              For entrance, reception, counter, or social media. Opens your digital menu without
              assigning a table.
            </p>
            <p className="text-[11px] font-mono mt-1.5 break-all" style={{ color: 'var(--dinovo-slate-blue)' }}>
              {restaurant.generalQrUrl}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleGeneral}
            className="rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          >
            {restaurant.generalQrEnabled ? 'Disable' : 'Enable'}
          </button>
          <button
            type="button"
            onClick={() => handleCopy(restaurant.generalQrUrl, 'General Restaurant QR')}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          >
            <Copy className="h-3.5 w-3.5" />
            Copy URL
          </button>
          <button
            type="button"
            onClick={() => tableService.downloadGeneralPng(restaurant.slug)}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          >
            <Download className="h-3.5 w-3.5" />
            PNG
          </button>
          <button
            type="button"
            onClick={() =>
              openPrintWindow(
                restaurant.name,
                'General Restaurant Menu QR',
                restaurant.generalQrUrl,
                'general-qr-svg'
              )
            }
            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
          <a
            href={`/menu/${restaurant.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
            style={{ backgroundColor: 'var(--dinovo-powder-blue)', color: 'var(--dinovo-navy)' }}
          >
            Open Menu
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Table QR List */}
      {tables.length === 0 ? (
        <div
          className="rounded-xl bg-[#FBF8EC] p-6 text-sm"
          style={{ border: '1px solid var(--dinovo-border)', color: 'var(--dinovo-slate-blue)' }}
        >
          No tables created yet. Add your first table above to generate its unique QR code.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tables.map((table) => {
            const svgContainerId = `table-qr-svg-${table.id}`;
            return (
              <div
                key={table.id}
                className={`rounded-xl bg-[#FBF8EC] p-5 flex flex-col justify-between gap-4 ${
                  !table.isActive ? 'opacity-65' : ''
                }`}
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                <div className="flex items-start gap-4">
                  <div
                    id={svgContainerId}
                    className="p-2.5 rounded-xl bg-[#FBF8EC] shrink-0 flex items-center justify-center"
                    style={{
                      border: '1px solid var(--dinovo-border)',
                      width: 108,
                      height: 108,
                    }}
                  >
                    {table.qrUrl && table.qrStatus === 'ACTIVE' ? (
                      <QRCodeSVG value={table.qrUrl} size={88} fgColor="#3A3D3A" />
                    ) : (
                      <span className="text-[11px] font-semibold text-center" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        QR Inactive
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                        {table.tableName}
                      </h3>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor:
                            table.qrStatus === 'ACTIVE'
                              ? 'rgba(112, 123, 109, 0.18)'
                              : 'rgba(191, 137, 127, 0.22)',
                          color: 'var(--dinovo-navy)',
                        }}
                      >
                        QR: {table.qrStatus}
                      </span>
                    </div>

                    <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      Seats: {table.capacity} · Table Status: {table.status}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      Created:{' '}
                      {new Date(table.qrCreatedAt || table.createdAt).toLocaleDateString()}
                    </p>

                    {table.qrUrl && (
                      <a
                        href={table.qrUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold underline pt-1"
                        style={{ color: 'var(--dinovo-navy)' }}
                      >
                        Test Table Menu Link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                {table.isActive && (
                  <div
                    className="pt-3 flex flex-wrap items-center gap-2"
                    style={{ borderTop: '1px solid var(--dinovo-border)' }}
                  >
                    {table.qrUrl && (
                      <>
                        <button
                          type="button"
                          onClick={() => tableService.downloadTablePng(table.id, table.tableName)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                          style={{ border: '1px solid var(--dinovo-border-strong)' }}
                        >
                          <Download className="h-3 w-3" />
                          Download PNG
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openPrintWindow(
                              restaurant.name,
                              table.tableName,
                              table.qrUrl!,
                              svgContainerId
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                          style={{ border: '1px solid var(--dinovo-border-strong)' }}
                        >
                          <Printer className="h-3 w-3" />
                          Print
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRegenerate(table)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    >
                      <RefreshCw className="h-3 w-3" />
                      Regenerate QR
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(table)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeactivate(table)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'rgba(191, 137, 127, 0.22)',
                        color: 'var(--dinovo-navy)',
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                      Deactivate
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
