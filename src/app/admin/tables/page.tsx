"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Table } from "@/types";
import toast from "react-hot-toast";

export default function TablesPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [newNumber, setNewNumber] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadTables(); }, []);

  async function loadTables() {
    try {
      setTables(await api.get<Table[]>("/tables"));
    } catch {
      toast.error("Stollar yuklanmadi");
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newNumber) return;
    setLoading(true);
    try {
      await api.post("/tables", { number: Number(newNumber) });
      toast.success("Stol qo'shildi");
      setNewNumber("");
      loadTables();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Stolni o'chirishni xohlaysizmi?")) return;
    try {
      await api.delete(`/tables/${id}`);
      toast.success("Stol o'chirildi");
      loadTables();
    } catch {
      toast.error("O'chirishda xatolik");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Stollar</h1>

      <form onSubmit={handleAdd} className="flex gap-3 bg-white p-4 rounded-xl shadow-sm">
        <input
          type="number"
          placeholder="Stol raqami"
          value={newNumber}
          onChange={(e) => setNewNumber(e.target.value)}
          min="1"
          className="flex-1 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 text-sm disabled:opacity-60"
        >
          + Qo'shish
        </button>
      </form>

      <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-8 gap-3">
        {tables.map((t) => (
          <div
            key={t.id}
            className={`relative rounded-xl p-4 text-center shadow-sm cursor-default ${
              t.status === "FREE"
                ? "bg-green-50 border-2 border-green-200"
                : "bg-red-50 border-2 border-red-200"
            }`}
          >
            <div className="text-2xl mb-1">🪑</div>
            <p className="font-bold text-gray-800">{t.number}-stol</p>
            <p className={`text-xs mt-0.5 ${t.status === "FREE" ? "text-green-600" : "text-red-600"}`}>
              {t.status === "FREE" ? "Bo'sh" : "Band"}
            </p>
            <button
              onClick={() => handleDelete(t.id)}
              className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-xs hover:bg-red-600 flex items-center justify-center"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {tables.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-2">🪑</p>
          <p>Hali stol qo'shilmagan</p>
        </div>
      )}
    </div>
  );
}
