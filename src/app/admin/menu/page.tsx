"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Product, Category } from "@/types";
import toast from "react-hot-toast";

interface ProductForm {
  name: string;
  categoryId: string;
  price: string;
  description: string;
  image: string;
}

const emptyForm: ProductForm = { name: "", categoryId: "", price: "", description: "", image: "" };

function formatPrice(n: number) {
  return n.toLocaleString("uz-UZ") + " so'm";
}

export default function MenuPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editId, setEditId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [newCat, setNewCat] = useState("");
  const [loading, setLoading] = useState(false);
  const [filterCat, setFilterCat] = useState<number | "all">("all");

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [prods, cats] = await Promise.all([
        api.get<Product[]>("/products?active=false"),
        api.get<Category[]>("/categories"),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Ma'lumotlar yuklanmadi");
    }
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCat.trim()) return;
    try {
      await api.post("/categories", { name: newCat });
      toast.success("Kategoriya qo'shildi");
      setNewCat("");
      loadData();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    }
  }

  async function openAdd() {
    setForm(emptyForm);
    setEditId(null);
    // Kategoriyalarni qayta yuklash (modal ochilganda)
    try {
      const cats = await api.get<Category[]>("/categories");
      setCategories(cats);
    } catch { /* ignore */ }
    setShowModal(true);
  }

  async function openEdit(p: Product) {
    setForm({
      name: p.name,
      categoryId: String(p.categoryId),
      price: String(p.price),
      description: p.description || "",
      image: p.image || "",
    });
    setEditId(p.id);
    try {
      const cats = await api.get<Category[]>("/categories");
      setCategories(cats);
    } catch { /* ignore */ }
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        name: form.name,
        categoryId: Number(form.categoryId),
        price: Number(form.price),
        description: form.description,
        image: form.image,
      };
      if (editId) {
        await api.put(`/products/${editId}`, payload);
        toast.success("Mahsulot yangilandi");
      } else {
        await api.post("/products", payload);
        toast.success("Mahsulot qo'shildi");
      }
      setShowModal(false);
      loadData();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    } finally {
      setLoading(false);
    }
  }

  async function toggleActive(p: Product) {
    try {
      await api.put(`/products/${p.id}`, { isActive: !p.isActive });
      toast.success(p.isActive ? "Mahsulot o'chirildi" : "Mahsulot yoqildi");
      loadData();
    } catch {
      toast.error("Xatolik");
    }
  }

  const filtered = filterCat === "all"
    ? products
    : products.filter((p) => p.categoryId === filterCat);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Menyu boshqaruvi</h1>
        <button
          onClick={openAdd}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
        >
          + Taom qo'shish
        </button>
      </div>

      {/* Kategoriya qo'shish */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <h2 className="font-semibold text-gray-700 mb-3">Kategoriyalar</h2>
        <div className="flex gap-3 mb-3">
          <form onSubmit={addCategory} className="flex gap-2 flex-1">
            <input
              placeholder="Yangi kategoriya nomi"
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              className="flex-1 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700"
            >
              Qo'shish
            </button>
          </form>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilterCat("all")}
            className={`px-3 py-1.5 rounded-full text-sm font-medium ${filterCat === "all" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
          >
            Hammasi ({products.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setFilterCat(c.id)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium ${filterCat === c.id ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
            >
              {c.name} ({c._count?.products || 0})
            </button>
          ))}
        </div>
      </div>

      {/* Mahsulotlar jadvali */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              {["Nomi", "Kategoriya", "Narx", "Holat", "Amallar"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div>
                    <p className="font-medium text-gray-800">{p.name}</p>
                    {p.description && (
                      <p className="text-xs text-gray-400 mt-0.5">{p.description}</p>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">{p.category?.name}</td>
                <td className="px-4 py-3 font-semibold text-gray-800">{formatPrice(p.price)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${p.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                    {p.isActive ? "Aktiv" : "Noaktiv"}
                  </span>
                </td>
                <td className="px-4 py-3 flex gap-2">
                  <button onClick={() => openEdit(p)} className="text-blue-600 text-sm hover:underline">
                    Tahrirlash
                  </button>
                  <button onClick={() => toggleActive(p)} className={`text-sm hover:underline ${p.isActive ? "text-red-500" : "text-green-600"}`}>
                    {p.isActive ? "O'chirish" : "Yoqish"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="text-4xl mb-2">🍽️</p>
            <p>Mahsulotlar yo'q</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-bold text-gray-800 mb-4">
              {editId ? "Taomni tahrirlash" : "Yangi taom"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                placeholder="Taom nomi *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                required
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Kategoriya tanlang *</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Narx (so'm) *"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
                min="0"
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                placeholder="Tavsif"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 text-sm"
                >
                  Bekor
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-medium text-sm disabled:opacity-60"
                >
                  {loading ? "Saqlanmoqda..." : "Saqlash"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
