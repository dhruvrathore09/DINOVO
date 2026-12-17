import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ApiError } from '../../services/api';
import { menuService, type CategoryRecord } from '../../services/menuService';

export function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await menuService.listCategories();
      setCategories(res.categories);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setDisplayOrder('0');
    setIsActive(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        displayOrder: Number(displayOrder) || 0,
        isActive,
      };
      if (editingId) {
        const res = await menuService.updateCategory(editingId, payload);
        setFeedback(res.message);
      } else {
        const res = await menuService.createCategory(payload);
        setFeedback(res.message);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.details?.[0]?.message || err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (cat: CategoryRecord) => {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description || '');
    setDisplayOrder(String(cat.displayOrder));
    setIsActive(cat.isActive);
    setFeedback('');
    setError('');
  };

  const handleDelete = async (cat: CategoryRecord) => {
    if (!window.confirm(`Delete category "${cat.name}" and any dishes inside it?`)) return;
    setError('');
    setFeedback('');
    try {
      const res = await menuService.deleteCategory(cat.id);
      setFeedback(res.message);
      if (editingId === cat.id) resetForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
          Category Management
        </h1>
        <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
          Create and order menu categories (e.g., Starters, Main Course, Beverages).
        </p>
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

      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-[#FBF8EC] p-5 space-y-4"
        style={{ border: '1px solid var(--dinovo-border)' }}
      >
        <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
          {editingId ? 'Edit Category' : 'Add New Category'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Category Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Starters"
              className="w-full rounded-xl px-3 py-2 text-sm"
              style={{ border: '1px solid var(--dinovo-border-strong)' }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description (Optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short category subtitle"
              className="w-full rounded-xl px-3 py-2 text-sm"
              style={{ border: '1px solid var(--dinovo-border-strong)' }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Display Order</label>
            <input
              type="number"
              min={0}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              className="w-full rounded-xl px-3 py-2 text-sm"
              style={{ border: '1px solid var(--dinovo-border-strong)' }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Active on customer menu
          </label>
          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
            >
              <Plus className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Category'}
            </button>
          </div>
        </div>
      </form>

      <div
        className="rounded-xl bg-[#FBF8EC] overflow-hidden"
        style={{ border: '1px solid var(--dinovo-border)' }}
      >
        {loading ? (
          <p className="p-6 text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Loading categories...
          </p>
        ) : categories.length === 0 ? (
          <p className="p-6 text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
            No categories yet. Add your first category above before adding menu items.
          </p>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--dinovo-border)' }}>
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm" style={{ color: 'var(--dinovo-navy)' }}>
                      {cat.name}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: cat.isActive
                          ? 'rgba(112, 123, 109, 0.18)'
                          : 'rgba(191, 137, 127, 0.22)',
                        color: 'var(--dinovo-navy)',
                      }}
                    >
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    {cat.description || 'No description'} · Order: {cat.displayOrder} · Items:{' '}
                    {cat._count?.items ?? 0}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'rgba(191, 137, 127, 0.22)',
                      color: 'var(--dinovo-navy)',
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
