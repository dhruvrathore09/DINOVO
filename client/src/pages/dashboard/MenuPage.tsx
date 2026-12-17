import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ApiError } from '../../services/api';
import {
  menuService,
  type CategoryRecord,
  type MenuItemRecord,
} from '../../services/menuService';

export function MenuPage() {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [items, setItems] = useState<MenuItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    categoryId: '',
    name: '',
    description: '',
    price: '',
    imageUrl: '',
    isVeg: true,
    isAvailable: true,
    isRecommended: false,
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [catRes, itemRes] = await Promise.all([
        menuService.listCategories(),
        menuService.listMenuItems(),
      ]);
      setCategories(catRes.categories);
      setItems(itemRes.items);
      if (!form.categoryId && catRes.categories.length > 0) {
        setForm((prev) => ({ ...prev, categoryId: catRes.categories[0].id }));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load menu items.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      categoryId: categories[0]?.id || '',
      name: '',
      description: '',
      price: '',
      imageUrl: '',
      isVeg: true,
      isAvailable: true,
      isRecommended: false,
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSaving(true);
    try {
      const payload = {
        categoryId: form.categoryId,
        name: form.name.trim(),
        description: form.description.trim() || null,
        price: Number(form.price),
        imageUrl: form.imageUrl.trim() || null,
        isVeg: form.isVeg,
        isAvailable: form.isAvailable,
        isRecommended: form.isRecommended,
      };
      if (editingId) {
        const res = await menuService.updateMenuItem(editingId, payload);
        setFeedback(res.message);
      } else {
        const res = await menuService.createMenuItem(payload);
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

  const startEdit = (item: MenuItemRecord) => {
    setEditingId(item.id);
    setForm({
      categoryId: item.categoryId,
      name: item.name,
      description: item.description || '',
      price: String(item.price),
      imageUrl: item.imageUrl || '',
      isVeg: item.isVeg,
      isAvailable: item.isAvailable,
      isRecommended: item.isRecommended,
    });
    setFeedback('');
    setError('');
  };

  const toggleAvailable = async (item: MenuItemRecord) => {
    setError('');
    try {
      await menuService.updateMenuItem(item.id, { isAvailable: !item.isAvailable });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update availability.');
    }
  };

  const handleDelete = async (item: MenuItemRecord) => {
    if (!window.confirm(`Delete "${item.name}" from your menu?`)) return;
    setError('');
    setFeedback('');
    try {
      const res = await menuService.deleteMenuItem(item.id);
      setFeedback(res.message);
      if (editingId === item.id) resetForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed.');
    }
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCat = filterCategory === 'ALL' || item.categoryId === filterCategory;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [items, search, filterCategory]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
          Menu Management
        </h1>
        <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
          Add dishes, set prices, toggle availability, and update your digital menu without
          reprinting QR codes.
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

      {!loading && categories.length === 0 ? (
        <div
          className="rounded-xl bg-[#FBF8EC] p-6 text-sm"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <p className="font-semibold" style={{ color: 'var(--dinovo-navy)' }}>
            Create a category first
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Every food item belongs to a category. Head over to Category Management to add your
            first category.
          </p>
          <Link
            to="/dashboard/categories"
            className="mt-4 inline-block rounded-xl px-4 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
          >
            Go to Category Management
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-[#FBF8EC] p-5 space-y-4"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            {editingId ? 'Edit Food Item' : 'Add New Food Item'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full rounded-xl px-3 py-2 text-sm bg-[#FBF8EC]"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Dish Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Paneer Tikka"
                className="w-full rounded-xl px-3 py-2 text-sm"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Price (₹)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="260"
                className="w-full rounded-xl px-3 py-2 text-sm"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Description (Optional)</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Ingredients or tasting notes"
                className="w-full rounded-xl px-3 py-2 text-sm"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Image URL (Optional)</label>
              <input
                type="url"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-xl px-3 py-2 text-sm"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isVeg}
                  onChange={(e) => setForm({ ...form, isVeg: e.target.checked })}
                />
                Vegetarian
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isAvailable}
                  onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                />
                Available
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isRecommended}
                  onChange={(e) => setForm({ ...form, isRecommended: e.target.checked })}
                />
                Recommended
              </label>
            </div>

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
                {saving ? 'Saving...' : editingId ? 'Save Dish' : 'Add Dish'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--dinovo-slate-blue)' }}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu items..."
            className="w-full rounded-xl bg-[#FBF8EC] pl-9 pr-3 py-2 text-sm"
            style={{ border: '1px solid var(--dinovo-border)' }}
          />
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="rounded-xl bg-[#FBF8EC] px-3 py-2 text-sm"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Items List */}
      <div
        className="rounded-xl bg-[#FBF8EC] overflow-hidden"
        style={{ border: '1px solid var(--dinovo-border)' }}
      >
        {loading ? (
          <p className="p-6 text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Loading menu items...
          </p>
        ) : filteredItems.length === 0 ? (
          <p className="p-6 text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
            No menu items found.
          </p>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--dinovo-border)' }}>
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="h-3 w-3 rounded-sm border flex items-center justify-center shrink-0"
                      style={{
                        borderColor: item.isVeg ? '#707B6D' : '#BF897F',
                      }}
                      title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: item.isVeg ? '#707B6D' : '#BF897F' }}
                      />
                    </span>
                    <span className="font-bold text-sm" style={{ color: 'var(--dinovo-navy)' }}>
                      {item.name}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: 'var(--dinovo-surface)',
                        color: 'var(--dinovo-slate-blue)',
                      }}
                    >
                      {item.category?.name}
                    </span>
                    {item.isRecommended && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: 'rgba(191, 137, 127, 0.22)',
                          color: 'var(--dinovo-navy)',
                        }}
                      >
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    ₹{item.price.toFixed(2)} {item.description ? `· ${item.description}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleAvailable(item)}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: item.isAvailable
                        ? 'rgba(112, 123, 109, 0.18)'
                        : 'rgba(191, 137, 127, 0.22)',
                      color: 'var(--dinovo-navy)',
                    }}
                  >
                    {item.isAvailable ? 'Available' : 'Unavailable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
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
