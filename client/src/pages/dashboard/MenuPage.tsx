import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AiMenuExtractorModal } from '../../components/AiMenuExtractorModal';
import { ApiError } from '../../services/api';
import {
  menuService,
  type CategoryRecord,
  type MenuItemRecord,
} from '../../services/menuService';

interface DishFormState {
  categoryId: string;
  name: string;
  description: string;
  price: string;
  imageUrl: string;
  isVeg: boolean;
  isAvailable: boolean;
  isRecommended: boolean;
}

const EMPTY_DISH_FORM: DishFormState = {
  categoryId: '',
  name: '',
  description: '',
  price: '',
  imageUrl: '',
  isVeg: true,
  isAvailable: true,
  isRecommended: false,
};

export function MenuPage() {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [items, setItems] = useState<MenuItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [search, setSearch] = useState('');

  // Create / Edit Category form
  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catDisplayOrder, setCatDisplayOrder] = useState('0');
  const [catIsActive, setCatIsActive] = useState(true);
  const [catSaving, setCatSaving] = useState(false);

  // Add / Edit Dish inside a category
  const [activeDishCategoryId, setActiveDishCategoryId] = useState<string | null>(null);
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [dishForm, setDishForm] = useState<DishFormState>(EMPTY_DISH_FORM);
  const [dishSaving, setDishSaving] = useState(false);

  // Collapse toggle per category (all expanded by default)
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [showAiExtractor, setShowAiExtractor] = useState(false);
  const [confirmClearMenu, setConfirmClearMenu] = useState(false);
  const [clearingMenu, setClearingMenu] = useState(false);

  const load = async () => {
    try {
      const [catRes, itemRes] = await Promise.all([
        menuService.listCategories(),
        menuService.listMenuItems(),
      ]);
      setCategories(catRes.categories);
      setItems(itemRes.items);
      if (catRes.categories.length === 0) {
        setShowNewCategoryForm(true);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load menu.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetCategoryForm = () => {
    setShowNewCategoryForm(false);
    setEditingCategoryId(null);
    setCatName('');
    setCatDescription('');
    setCatDisplayOrder('0');
    setCatIsActive(true);
  };

  const resetDishForm = () => {
    setActiveDishCategoryId(null);
    setEditingDishId(null);
    setDishForm(EMPTY_DISH_FORM);
  };

  const openNewCategoryForm = () => {
    resetDishForm();
    setEditingCategoryId(null);
    setCatName('');
    setCatDescription('');
    setCatDisplayOrder(String(categories.length));
    setCatIsActive(true);
    setShowNewCategoryForm(true);
    setError('');
    setFeedback('');
  };

  const startEditCategory = (cat: CategoryRecord) => {
    resetDishForm();
    setShowNewCategoryForm(false);
    setEditingCategoryId(cat.id);
    setCatName(cat.name);
    setCatDescription(cat.description || '');
    setCatDisplayOrder(String(cat.displayOrder));
    setCatIsActive(cat.isActive);
    setError('');
    setFeedback('');
  };

  const handleCategorySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setCatSaving(true);
    try {
      const payload = {
        name: catName.trim(),
        description: catDescription.trim() || null,
        displayOrder: Number(catDisplayOrder) || 0,
        isActive: catIsActive,
      };
      if (editingCategoryId) {
        const res = await menuService.updateCategory(editingCategoryId, payload);
        setFeedback(res.message);
      } else {
        const res = await menuService.createCategory(payload);
        setFeedback(res.message);
        // Automatically open "Add Dish" inside the newly created category for smooth flow
        setActiveDishCategoryId(res.category.id);
        setEditingDishId(null);
        setDishForm({ ...EMPTY_DISH_FORM, categoryId: res.category.id });
      }
      resetCategoryForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.details?.[0]?.message || err.message : 'Save failed.');
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: CategoryRecord) => {
    if (!window.confirm(`Delete category "${cat.name}" and any dishes inside it?`)) return;
    setError('');
    setFeedback('');
    try {
      const res = await menuService.deleteCategory(cat.id);
      setFeedback(res.message);
      if (editingCategoryId === cat.id) resetCategoryForm();
      if (activeDishCategoryId === cat.id) resetDishForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed.');
    }
  };

  const openAddDishForCategory = (categoryId: string) => {
    resetCategoryForm();
    setCollapsedCategories((prev) => ({ ...prev, [categoryId]: false }));
    setActiveDishCategoryId(categoryId);
    setEditingDishId(null);
    setDishForm({ ...EMPTY_DISH_FORM, categoryId });
    setError('');
    setFeedback('');
  };

  const startEditDish = (item: MenuItemRecord) => {
    resetCategoryForm();
    setCollapsedCategories((prev) => ({ ...prev, [item.categoryId]: false }));
    setActiveDishCategoryId(item.categoryId);
    setEditingDishId(item.id);
    setDishForm({
      categoryId: item.categoryId,
      name: item.name,
      description: item.description || '',
      price: String(item.price),
      imageUrl: item.imageUrl || '',
      isVeg: item.isVeg,
      isAvailable: item.isAvailable,
      isRecommended: item.isRecommended,
    });
    setError('');
    setFeedback('');
  };

  const handleDishSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setDishSaving(true);
    try {
      const payload = {
        categoryId: dishForm.categoryId,
        name: dishForm.name.trim(),
        description: dishForm.description.trim() || null,
        price: Number(dishForm.price),
        imageUrl: dishForm.imageUrl.trim() || null,
        isVeg: dishForm.isVeg,
        isAvailable: dishForm.isAvailable,
        isRecommended: dishForm.isRecommended,
      };
      if (editingDishId) {
        const res = await menuService.updateMenuItem(editingDishId, payload);
        setFeedback(res.message);
      } else {
        const res = await menuService.createMenuItem(payload);
        setFeedback(res.message);
      }
      resetDishForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.details?.[0]?.message || err.message : 'Save failed.');
    } finally {
      setDishSaving(false);
    }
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

  const handleDeleteDish = async (item: MenuItemRecord) => {
    if (!window.confirm(`Delete "${item.name}" from your menu?`)) return;
    setError('');
    setFeedback('');
    try {
      const res = await menuService.deleteMenuItem(item.id);
      setFeedback(res.message);
      if (editingDishId === item.id) resetDishForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed.');
    }
  };

  const toggleCollapse = (categoryId: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [categoryId]: !prev[categoryId] }));
  };

  const handleClearFullMenu = async () => {
    setError('');
    setFeedback('');
    setClearingMenu(true);
    try {
      const res = await menuService.clearWholeMenu();
      resetCategoryForm();
      resetDishForm();
      setConfirmClearMenu(false);
      setFeedback(res.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to clear menu.');
    } finally {
      setClearingMenu(false);
    }
  };

  const itemsByCategory = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map = new Map<string, MenuItemRecord[]>();
    for (const cat of categories) {
      map.set(cat.id, []);
    }
    for (const item of items) {
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.category?.name && item.category.name.toLowerCase().includes(q));
      if (!matchesQuery) continue;
      const bucket = map.get(item.categoryId);
      if (bucket) {
        bucket.push(item);
      } else {
        map.set(item.categoryId, [item]);
      }
    }
    return map;
  }, [categories, items, search]);

  const sortedCategories = useMemo(
    () =>
      [...categories].sort((a, b) =>
        a.displayOrder !== b.displayOrder
          ? a.displayOrder - b.displayOrder
          : a.name.localeCompare(b.name)
      ),
    [categories]
  );

  const renderCategoryForm = (isEditing: boolean) => (
    <form
      onSubmit={handleCategorySubmit}
      className="rounded-xl p-4 sm:p-5 space-y-4"
      style={{
        backgroundColor: 'var(--dinovo-surface)',
        border: '1px solid var(--dinovo-border-strong)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
          {isEditing ? 'Edit Category' : 'Step 1 · Create New Category'}
        </h2>
        <span className="text-[11px]" style={{ color: 'var(--dinovo-slate-blue)' }}>
          Add dishes directly inside once saved
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium mb-1">Category Name</label>
          <input
            type="text"
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="e.g. Starters, Main Course, Drinks"
            className="w-full rounded-xl px-3 py-2 text-sm"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Description (Optional)</label>
          <input
            type="text"
            value={catDescription}
            onChange={(e) => setCatDescription(e.target.value)}
            placeholder="Short subtitle for guests"
            className="w-full rounded-xl px-3 py-2 text-sm"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Display Order</label>
          <input
            type="number"
            min={0}
            value={catDisplayOrder}
            onChange={(e) => setCatDisplayOrder(e.target.value)}
            className="w-full rounded-xl px-3 py-2 text-sm"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={catIsActive}
            onChange={(e) => setCatIsActive(e.target.checked)}
          />
          Active on customer menu
        </label>
        <div className="flex items-center gap-2">
          {(categories.length > 0 || isEditing) && (
            <button
              type="button"
              onClick={resetCategoryForm}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
              style={{ border: '1px solid var(--dinovo-border-strong)' }}
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={catSaving}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
          >
            <Plus className="h-3.5 w-3.5" />
            {catSaving ? 'Saving...' : isEditing ? 'Save Category' : 'Create Category'}
          </button>
        </div>
      </div>
    </form>
  );

  const renderDishForm = (cat: CategoryRecord) => (
    <form
      onSubmit={handleDishSubmit}
      className="p-4 sm:p-5 space-y-4 border-t"
      style={{
        backgroundColor: 'rgba(247, 242, 224, 0.72)',
        borderColor: 'var(--dinovo-border)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--dinovo-navy)' }}>
          {editingDishId ? `Edit Dish in ${cat.name}` : `Add Dish to ${cat.name}`}
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium mb-1">Dish Name</label>
          <input
            type="text"
            required
            value={dishForm.name}
            onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })}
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
            value={dishForm.price}
            onChange={(e) => setDishForm({ ...dishForm, price: e.target.value })}
            placeholder="260"
            className="w-full rounded-xl px-3 py-2 text-sm"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          />
        </div>
        {editingDishId ? (
          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <select
              required
              value={dishForm.categoryId}
              onChange={(e) => setDishForm({ ...dishForm, categoryId: e.target.value })}
              className="w-full rounded-xl px-3 py-2 text-sm bg-[#FBF8EC]"
              style={{ border: '1px solid var(--dinovo-border-strong)' }}
            >
              {sortedCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label className="block text-xs font-medium mb-1">Image URL (Optional)</label>
            <input
              type="url"
              value={dishForm.imageUrl}
              onChange={(e) => setDishForm({ ...dishForm, imageUrl: e.target.value })}
              placeholder="https://..."
              className="w-full rounded-xl px-3 py-2 text-sm"
              style={{ border: '1px solid var(--dinovo-border-strong)' }}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium mb-1">Description (Optional)</label>
          <input
            type="text"
            value={dishForm.description}
            onChange={(e) => setDishForm({ ...dishForm, description: e.target.value })}
            placeholder="Ingredients or tasting notes"
            className="w-full rounded-xl px-3 py-2 text-sm"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          />
        </div>
        {editingDishId && (
          <div>
            <label className="block text-xs font-medium mb-1">Image URL (Optional)</label>
            <input
              type="url"
              value={dishForm.imageUrl}
              onChange={(e) => setDishForm({ ...dishForm, imageUrl: e.target.value })}
              placeholder="https://..."
              className="w-full rounded-xl px-3 py-2 text-sm"
              style={{ border: '1px solid var(--dinovo-border-strong)' }}
            />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={dishForm.isVeg}
              onChange={(e) => setDishForm({ ...dishForm, isVeg: e.target.checked })}
            />
            Vegetarian
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={dishForm.isAvailable}
              onChange={(e) => setDishForm({ ...dishForm, isAvailable: e.target.checked })}
            />
            Available
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={dishForm.isRecommended}
              onChange={(e) => setDishForm({ ...dishForm, isRecommended: e.target.checked })}
            />
            Recommended
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetDishForm}
            className="rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={dishSaving}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
          >
            <Plus className="h-3.5 w-3.5" />
            {dishSaving ? 'Saving...' : editingDishId ? 'Save Dish' : `Add to ${cat.name}`}
          </button>
        </div>
      </div>
    </form>
  );

  return (
    <div className="space-y-6">
      {/* Header + Primary Create Category CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            Menu &amp; Categories
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Create categories first, then add and manage dishes directly inside each category —{' '}
            {categories.length} {categories.length === 1 ? 'category' : 'categories'} · {items.length}{' '}
            {items.length === 1 ? 'dish' : 'dishes'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {(categories.length > 0 || items.length > 0) && (
            <button
              type="button"
              onClick={() => {
                setError('');
                setFeedback('');
                setConfirmClearMenu((prev) => !prev);
              }}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer transition-colors hover:bg-[#BF897F]/20"
              style={{
                backgroundColor: '#FBF8EC',
                color: '#3A3D3A',
                border: '1px solid rgba(191, 137, 127, 0.7)',
              }}
            >
              <Trash2 className="h-4 w-4 text-[#BF897F]" />
              Remove Full Menu
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAiExtractor(true)}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer transition-colors hover:bg-[#DAC2B2]/35"
            style={{
              backgroundColor: '#FBF8EC',
              color: '#3A3D3A',
              border: '1.5px solid #BF897F',
            }}
          >
            <Sparkles className="h-4 w-4 text-[#BF897F]" />
            AI Extract Menu
          </button>

          <button
            type="button"
            onClick={openNewCategoryForm}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
          >
            <FolderPlus className="h-4 w-4" />
            New Category
          </button>
        </div>
      </div>

      {confirmClearMenu && (
        <div
          role="alert"
          className="rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{
            backgroundColor: 'rgba(191, 137, 127, 0.18)',
            border: '1.5px solid #BF897F',
            color: '#3A3D3A',
          }}
        >
          <div className="text-xs sm:text-sm">
            <p className="font-bold">Remove your entire current menu?</p>
            <p className="text-xs mt-0.5" style={{ color: '#707B6D' }}>
              This deletes all {categories.length} category(s) and {items.length} dish(es). Past
              order receipts remain preserved.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={clearingMenu}
              onClick={() => setConfirmClearMenu(false)}
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
              style={{ border: '1px solid #DAC2B2', backgroundColor: '#FBF8EC' }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={clearingMenu}
              onClick={() => void handleClearFullMenu()}
              className="rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
            >
              {clearingMenu ? 'Removing...' : 'Yes, Remove Full Menu'}
            </button>
          </div>
        </div>
      )}

      <AiMenuExtractorModal
        open={showAiExtractor}
        onClose={() => setShowAiExtractor(false)}
        onImported={async (msg) => {
          setFeedback(msg);
          await load();
        }}
      />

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

      {/* New Category Form (when opened or when restaurant has 0 categories) */}
      {showNewCategoryForm && !editingCategoryId && renderCategoryForm(false)}

      {/* Search across all categories & dishes */}
      {categories.length > 0 && (
        <div className="relative">
          <Search
            className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--dinovo-slate-blue)' }}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dishes or categories..."
            className="w-full rounded-xl bg-[#FBF8EC] pl-10 pr-3 py-2.5 text-sm"
            style={{ border: '1px solid var(--dinovo-border)' }}
          />
        </div>
      )}

      {/* Organized Category Sections with their Dishes inside */}
      {loading ? (
        <div
          className="rounded-xl bg-[#FBF8EC] p-6 text-sm"
          style={{ border: '1px solid var(--dinovo-border)', color: 'var(--dinovo-slate-blue)' }}
        >
          Loading menu categories and dishes...
        </div>
      ) : sortedCategories.length === 0 ? (
        <div
          className="rounded-xl bg-[#FBF8EC] p-6 text-sm"
          style={{ border: '1px solid var(--dinovo-border)', color: 'var(--dinovo-slate-blue)' }}
        >
          No categories yet. Create your first category above (like <strong>Starters</strong> or{' '}
          <strong>Coffee</strong>), then add dishes inside it.
        </div>
      ) : (
        <div className="space-y-4">
          {sortedCategories.map((cat) => {
            const catItems = itemsByCategory.get(cat.id) ?? [];
            const isEditingThisCategory = editingCategoryId === cat.id;
            const isAddingOrEditingDishHere = activeDishCategoryId === cat.id;
            const isCollapsed = Boolean(collapsedCategories[cat.id]) && !search.trim();

            if (
              search.trim() &&
              catItems.length === 0 &&
              !cat.name.toLowerCase().includes(search.trim().toLowerCase())
            ) {
              return null;
            }

            return (
              <section
                key={cat.id}
                className="rounded-xl bg-[#FBF8EC] overflow-hidden"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                {/* Category Header */}
                <div className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleCollapse(cat.id)}
                    className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                  >
                    <span className="mt-1 shrink-0" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      {isCollapsed ? (
                        <ChevronRight className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2
                          className="font-display text-lg font-bold"
                          style={{ color: 'var(--dinovo-navy)' }}
                        >
                          {cat.name}
                        </h2>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: cat.isActive
                              ? 'rgba(112, 123, 109, 0.18)'
                              : 'rgba(191, 137, 127, 0.22)',
                            color: 'var(--dinovo-navy)',
                          }}
                        >
                          {cat.isActive ? 'Active' : 'Hidden'}
                        </span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: 'var(--dinovo-surface)',
                            color: 'var(--dinovo-slate-blue)',
                          }}
                        >
                          {catItems.length} {catItems.length === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        {cat.description || 'No description'} · Order: {cat.displayOrder}
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-2 pl-6 md:pl-0">
                    <button
                      type="button"
                      onClick={() => openAddDishForCategory(cat.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Dish
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditCategory(cat)}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    >
                      <Pencil className="h-3 w-3" />
                      Edit Category
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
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

                {/* Inline Edit Category Form */}
                {isEditingThisCategory && <div className="px-4 pb-4">{renderCategoryForm(true)}</div>}

                {/* Inline Add / Edit Dish Form for this category */}
                {isAddingOrEditingDishHere && renderDishForm(cat)}

                {/* Dishes inside this category */}
                {!isCollapsed && (
                  <div className="border-t" style={{ borderColor: 'var(--dinovo-border)' }}>
                    {catItems.length === 0 ? (
                      <div
                        className="px-5 py-4 flex flex-wrap items-center justify-between gap-2 text-xs"
                        style={{ color: 'var(--dinovo-slate-blue)' }}
                      >
                        <span>
                          {search.trim()
                            ? `No matching dishes in ${cat.name}.`
                            : `No dishes in ${cat.name} yet.`}
                        </span>
                        {!isAddingOrEditingDishHere && !search.trim() && (
                          <button
                            type="button"
                            onClick={() => openAddDishForCategory(cat.id)}
                            className="font-semibold underline cursor-pointer"
                            style={{ color: 'var(--dinovo-navy)' }}
                          >
                            + Add first dish to {cat.name}
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="divide-y" style={{ borderColor: 'var(--dinovo-border)' }}>
                        {catItems.map((item) => (
                          <div
                            key={item.id}
                            className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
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
                                    style={{
                                      backgroundColor: item.isVeg ? '#707B6D' : '#BF897F',
                                    }}
                                  />
                                </span>
                                <span
                                  className="font-bold text-sm"
                                  style={{ color: 'var(--dinovo-navy)' }}
                                >
                                  {item.name}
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
                              <p
                                className="text-xs mt-1"
                                style={{ color: 'var(--dinovo-slate-blue)' }}
                              >
                                ₹{item.price.toFixed(2)}{' '}
                                {item.description ? `· ${item.description}` : ''}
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
                                onClick={() => startEditDish(item)}
                                className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                                style={{ border: '1px solid var(--dinovo-border-strong)' }}
                              >
                                <Pencil className="h-3 w-3" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDish(item)}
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
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
