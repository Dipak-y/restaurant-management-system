
import { useEffect, useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, RefreshCw, X } from "lucide-react";
import api from "../../services/api";

interface Category {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
}

interface MenuItem {
  id: number;
  name: string;
  description: string | null;
  price: string;
  category: number;
  category_name: string;
  image: string | null;
  is_available: boolean;
  is_featured: boolean;
}

const emptyCategory = {
  name: "",
  description: "",
  is_active: true,
  sort_order: 0,
};

const emptyItem = {
  name: "",
  description: "",
  price: "",
  category: "",
  is_available: true,
  is_featured: false,
};

function getError(error: any) {
  const data = error.response?.data;

  if (!data) return "Something went wrong. Please try again.";

  if (typeof data === "string") return data;
  if (data.detail) return data.detail;

  return Object.entries(data)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : value}`)
    .join("\n");
}

function getArray<T>(data: any): T[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

export default function MenuManager() {
  const [activeTab, setActiveTab] = useState<"items" | "categories">("items");
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [showItemForm, setShowItemForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);

  const [editingItem, setEditingItem] = useState<number | null>(null);
  const [editingCategory, setEditingCategory] = useState<number | null>(null);

  const [itemForm, setItemForm] = useState(emptyItem);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);
  const [image, setImage] = useState<File | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [categoryResponse, itemResponse] = await Promise.all([
        api.get("/menu/admin/categories/"),
        api.get("/menu/admin/items/"),
      ]);

      setCategories(getArray<Category>(categoryResponse.data));
      setItems(getArray<MenuItem>(itemResponse.data));
    } catch (err: any) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openNewItem = () => {
    setEditingItem(null);
    setItemForm(emptyItem);
    setImage(null);
    setShowItemForm(true);
  };

  const openEditItem = (item: MenuItem) => {
    setEditingItem(item.id);
    setItemForm({
      name: item.name,
      description: item.description || "",
      price: item.price,
      category: String(item.category),
      is_available: item.is_available,
      is_featured: item.is_featured,
    });
    setImage(null);
    setShowItemForm(true);
  };

  const saveItem = async (event: FormEvent) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const formData = new FormData();
      formData.append("name", itemForm.name);
      formData.append("description", itemForm.description);
      formData.append("price", itemForm.price);
      formData.append("category", itemForm.category);
      formData.append("is_available", String(itemForm.is_available));
      formData.append("is_featured", String(itemForm.is_featured));

      if (image) {
        formData.append("image", image);
      }

      if (editingItem) {
        await api.patch(`/menu/admin/items/${editingItem}/`, formData);
      } else {
        await api.post("/menu/admin/items/", formData);
      }

      setShowItemForm(false);
      await loadData();
    } catch (err: any) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const openNewCategory = () => {
    setEditingCategory(null);
    setCategoryForm(emptyCategory);
    setShowCategoryForm(true);
  };

  const openEditCategory = (category: Category) => {
    setEditingCategory(category.id);
    setCategoryForm({
      name: category.name,
      description: category.description || "",
      is_active: category.is_active,
      sort_order: category.sort_order,
    });
    setShowCategoryForm(true);
  };

  const saveCategory = async (event: FormEvent) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      if (editingCategory) {
        await api.patch(
          `/menu/admin/categories/${editingCategory}/`,
          categoryForm
        );
      } else {
        await api.post("/menu/admin/categories/", categoryForm);
      }

      setShowCategoryForm(false);
      await loadData();
    } catch (err: any) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this menu item?")) {
      return;
    }

    try {
      setError("");
      await api.delete(`/menu/admin/items/${id}/`);
      await loadData();
    } catch (err: any) {
      setError(getError(err));
    }
  };

  const deleteCategory = async (id: number) => {
    if (!window.confirm(
      "Delete this category? This may also delete its menu items."
    )) {
      return;
    }

    try {
      setError("");
      await api.delete(`/menu/admin/categories/${id}/`);
      await loadData();
    } catch (err: any) {
      setError(getError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Menu Manager</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage food items, categories, prices and availability.
          </p>
        </div>

        <button
          onClick={loadData}
          className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50"
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {error && (
        <div className="whitespace-pre-wrap rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 rounded-xl bg-gray-100 p-1">
          <button
            onClick={() => setActiveTab("items")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              activeTab === "items" ? "bg-white shadow" : "text-gray-500"
            }`}
          >
            Menu Items ({items.length})
          </button>

          <button
            onClick={() => setActiveTab("categories")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              activeTab === "categories" ? "bg-white shadow" : "text-gray-500"
            }`}
          >
            Categories ({categories.length})
          </button>
        </div>

        <button
          onClick={
            activeTab === "items" ? openNewItem : openNewCategory
          }
          className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
        >
          <Plus size={18} />
          {activeTab === "items" ? "Add Menu Item" : "Add Category"}
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl bg-white p-10 text-center text-gray-500">
          Loading menu...
        </div>
      ) : activeTab === "items" ? (
        <div className="overflow-x-auto rounded-2xl border bg-white shadow-sm">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-500">
              <tr>
                <th className="px-5 py-4">Food Item</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Price</th>
                <th className="px-5 py-4">Availability</th>
                <th className="px-5 py-4">Featured</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {item.image ? (
                        <img
                          src={
                            item.image.startsWith("http")
                              ? item.image
                              : `http://127.0.0.1:8000${item.image}`
                          }
                          alt={item.name}
                          className="h-12 w-12 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-lg bg-gray-100" />
                      )}
                      <div>
                        <p className="font-semibold">{item.name}</p>
                        <p className="max-w-48 truncate text-xs text-gray-500">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">{item.category_name}</td>
                  <td className="px-5 py-4 font-semibold">
                    Rs. {Number(item.price).toLocaleString()}
                  </td>
                  <td className="px-5 py-4">
                    <span className={item.is_available ? "text-green-600" : "text-red-600"}>
                      {item.is_available ? "Available" : "Unavailable"}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    {item.is_featured ? "Yes" : "No"}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex gap-3">
                      <button
                        onClick={() => openEditItem(item)}
                        className="text-blue-600 hover:text-blue-800"
                        aria-label="Edit item"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        onClick={() => deleteItem(item.id)}
                        className="text-red-600 hover:text-red-800"
                        aria-label="Delete item"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {items.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-gray-500">
                    No menu items found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border bg-white shadow-sm">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-500">
              <tr>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Description</th>
                <th className="px-5 py-4">Sort Order</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {categories.map((category) => (
                <tr key={category.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4 font-semibold">{category.name}</td>
                  <td className="px-5 py-4">{category.description || "—"}</td>
                  <td className="px-5 py-4">{category.sort_order}</td>
                  <td className="px-5 py-4">
                    {category.is_active ? "Active" : "Inactive"}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex gap-3">
                      <button
                        onClick={() => openEditCategory(category)}
                        className="text-blue-600"
                        aria-label="Edit category"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        onClick={() => deleteCategory(category.id)}
                        className="text-red-600"
                        aria-label="Delete category"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {categories.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-gray-500">
                    No categories found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showItemForm && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <form
            onSubmit={saveItem}
            className="my-6 w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingItem ? "Edit Menu Item" : "Add Menu Item"}
              </h2>
              <button type="button" onClick={() => setShowItemForm(false)}>
                <X />
              </button>
            </div>

            <input
              required
              placeholder="Food name"
              className="w-full rounded-lg border p-3"
              value={itemForm.name}
              onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
            />

            <textarea
              placeholder="Description"
              className="w-full rounded-lg border p-3"
              value={itemForm.description}
              onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
            />

            <input
              required
              type="number"
              min="0"
              step="0.01"
              placeholder="Price"
              className="w-full rounded-lg border p-3"
              value={itemForm.price}
              onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
            />

            <select
              required
              className="w-full rounded-lg border p-3"
              value={itemForm.category}
              onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
            >
              <option value="">Select category</option>
              {categories.filter((c) => c.is_active).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <div>
              <label className="mb-2 block text-sm font-medium">Food image</label>
              <input
                type="file"
                accept="image/*"
                className="w-full rounded-lg border p-3"
                onChange={(e) => setImage(e.target.files?.[0] || null)}
              />
              <p className="mt-1 text-xs text-gray-500">
                Leave empty when editing to keep the existing image.
              </p>
            </div>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={itemForm.is_available}
                onChange={(e) => setItemForm({ ...itemForm, is_available: e.target.checked })}
              />
              Available for customers
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={itemForm.is_featured}
                onChange={(e) => setItemForm({ ...itemForm, is_featured: e.target.checked })}
              />
              Featured item
            </label>

            <button
              disabled={saving}
              className="w-full rounded-xl bg-orange-500 p-3 font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : editingItem ? "Update Item" : "Create Item"}
            </button>
          </form>
        </div>
      )}

      {showCategoryForm && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <form
            onSubmit={saveCategory}
            className="my-6 w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingCategory ? "Edit Category" : "Add Category"}
              </h2>
              <button type="button" onClick={() => setShowCategoryForm(false)}>
                <X />
              </button>
            </div>

            <input
              required
              placeholder="Category name"
              className="w-full rounded-lg border p-3"
              value={categoryForm.name}
              onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
            />

            <textarea
              placeholder="Description"
              className="w-full rounded-lg border p-3"
              value={categoryForm.description || ""}
              onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
            />

            <input
              type="number"
              min="0"
              placeholder="Sort order"
              className="w-full rounded-lg border p-3"
              value={categoryForm.sort_order}
              onChange={(e) => setCategoryForm({ ...categoryForm, sort_order: Number(e.target.value) })}
            />

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={categoryForm.is_active}
                onChange={(e) => setCategoryForm({ ...categoryForm, is_active: e.target.checked })}
              />
              Active category
            </label>

            <button
              disabled={saving}
              className="w-full rounded-xl bg-orange-500 p-3 font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : editingCategory ? "Update Category" : "Create Category"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
