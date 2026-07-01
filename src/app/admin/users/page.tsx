"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { User, Role } from "@/types";
import toast from "react-hot-toast";

const ROLES: Role[] = ["WAITER", "CASHIER", "COOK"];
const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Admin",
  WAITER: "Ofitsiant",
  CASHIER: "Kassir",
  COOK: "Oshpaz",
};
const ROLE_COLORS: Record<Role, string> = {
  ADMIN: "bg-purple-100 text-purple-700",
  WAITER: "bg-blue-100 text-blue-700",
  CASHIER: "bg-green-100 text-green-700",
  COOK: "bg-orange-100 text-orange-700",
};

interface FormState {
  name: string; phone: string; login: string; password: string; role: Role;
}
const emptyForm: FormState = { name: "", phone: "", login: "", password: "", role: "WAITER" };

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editId, setEditId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showInactive, setShowInactive] = useState(false);

  useEffect(() => { loadUsers(); }, []);

  async function loadUsers() {
    try {
      const data = await api.get<User[]>("/users");
      setUsers(data);
    } catch {
      toast.error("Xodimlar yuklanmadi");
    }
  }

  function openAdd() { setForm(emptyForm); setEditId(null); setShowModal(true); }
  function openEdit(u: User) {
    setForm({ name: u.name, phone: u.phone || "", login: u.login, password: "", role: u.role });
    setEditId(u.id);
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (editId) {
        const payload: Partial<FormState> = { ...form };
        if (!payload.password) delete payload.password;
        await api.put(`/users/${editId}`, payload);
        toast.success("Xodim yangilandi");
      } else {
        await api.post("/users", form);
        toast.success("Xodim qo'shildi");
      }
      setShowModal(false);
      loadUsers();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    } finally {
      setLoading(false);
    }
  }

  async function toggleActive(u: User) {
    const action = u.isActive ? "bloklash" : "faollashtirish";
    if (!confirm(`${u.name}ni ${action}ni xohlaysizmi?`)) return;
    try {
      await api.put(`/users/${u.id}`, { isActive: !u.isActive });
      toast.success(u.isActive ? `${u.name} bloklandi` : `${u.name} faollashtirildi`);
      loadUsers();
    } catch {
      toast.error("Xatolik");
    }
  }

  const activeUsers = users.filter((u) => u.isActive);
  const inactiveUsers = users.filter((u) => !u.isActive);
  const displayed = showInactive ? users : activeUsers;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white">Xodimlar</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {activeUsers.length} ta faol
            {inactiveUsers.length > 0 && (
              <span className="text-red-400"> · {inactiveUsers.length} ta bloklangan</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {inactiveUsers.length > 0 && (
            <button
              onClick={() => setShowInactive(!showInactive)}
              className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition border ${
                showInactive
                  ? "bg-slate-700 text-white border-slate-600"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300"
              }`}
            >
              {showInactive ? "Bloklanganlari yashirish" : `Bloklanganlari ko'rsatish (${inactiveUsers.length})`}
            </button>
          )}
          <button
            onClick={openAdd}
            className="px-3.5 sm:px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium text-xs sm:text-sm hover:bg-indigo-700 transition whitespace-nowrap"
          >
            + Xodim qo'shish
          </button>
        </div>
      </div>

      {/* Xodimlar — mobil: kartochka ro'yxati */}
      <div className="sm:hidden space-y-2.5">
        {displayed.map((u) => (
          <div key={u.id} className={`bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 p-3.5 ${!u.isActive ? "opacity-60" : ""}`}>
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-white text-sm font-bold flex-shrink-0 ${
                u.role === "ADMIN" ? "bg-purple-500" :
                u.role === "WAITER" ? "bg-blue-500" :
                u.role === "CASHIER" ? "bg-green-500" : "bg-orange-500"
              }`}>
                {u.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm truncate">{u.name}</p>
                <p className="text-xs text-slate-400">{u.phone || "—"}</p>
              </div>
              <span className={`shrink-0 px-2 py-1 rounded-full text-[11px] font-medium ${ROLE_COLORS[u.role]}`}>
                {ROLE_LABELS[u.role]}
              </span>
            </div>

            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-50 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <code className="text-[11px] bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-600 dark:text-slate-300">
                  {u.login}
                </code>
                {u.isActive ? (
                  <span className="flex items-center gap-1 text-[11px] font-medium text-green-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                    Faol
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[11px] font-medium text-red-500">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                    Bloklangan
                  </span>
                )}
              </div>
            </div>

            {u.role !== "ADMIN" && (
              <div className="flex gap-4 mt-3 pt-2.5 border-t border-slate-50 dark:border-slate-800">
                <button onClick={() => openEdit(u)} className="text-indigo-600 dark:text-indigo-400 text-sm font-medium">
                  ✏️ Tahrirlash
                </button>
                <button
                  onClick={() => toggleActive(u)}
                  className={`text-sm font-medium ${u.isActive ? "text-red-500" : "text-green-600"}`}
                >
                  {u.isActive ? "🔒 Bloklash" : "✅ Faollashtirish"}
                </button>
              </div>
            )}
          </div>
        ))}

        {displayed.length === 0 && (
          <div className="text-center py-12 text-slate-400 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800">
            <p className="text-3xl mb-2">👥</p>
            <p>Xodimlar yo'q</p>
          </div>
        )}
      </div>

      {/* Xodimlar jadvali — sm va undan katta ekranlar */}
      <div className="hidden sm:block bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
              <tr>
                {["Ism", "Telefon", "Login", "Lavozim", "Holat", "Amallar"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {displayed.map((u) => (
                <tr key={u.id} className={`transition ${!u.isActive ? "opacity-50" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${
                        u.role === "ADMIN" ? "bg-purple-500" :
                        u.role === "WAITER" ? "bg-blue-500" :
                        u.role === "CASHIER" ? "bg-green-500" : "bg-orange-500"
                      }`}>
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">{u.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-sm whitespace-nowrap">{u.phone || "—"}</td>
                  <td className="px-4 py-3">
                    <code className="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {u.login}
                    </code>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${ROLE_COLORS[u.role]}`}>
                      {ROLE_LABELS[u.role]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {u.isActive ? (
                      <span className="flex items-center gap-1.5 text-xs font-medium text-green-600 whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                        Faol
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-xs font-medium text-red-500 whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                        Bloklangan
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {u.role !== "ADMIN" && (
                      <div className="flex items-center gap-3 whitespace-nowrap">
                        <button
                          onClick={() => openEdit(u)}
                          className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-900/20 dark:text-indigo-400 dark:hover:bg-indigo-900/40 transition font-semibold border border-indigo-200 dark:border-indigo-800"
                        >
                          ✏️ Tahrirlash
                        </button>
                        <button
                          onClick={() => toggleActive(u)}
                          className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg font-semibold transition border ${
                            u.isActive
                              ? "bg-red-50 text-red-600 hover:bg-red-100 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900 dark:hover:bg-red-950/40"
                              : "bg-green-50 text-green-600 hover:bg-green-100 border-green-200 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900 dark:hover:bg-green-950/40"
                          }`}
                        >
                          {u.isActive ? "🔒 Bloklash" : "✅ Faollashtirish"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {displayed.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            <p className="text-3xl mb-2">👥</p>
            <p>Xodimlar yo'q</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl shadow-xl p-5 sm:p-6 w-full max-w-md border border-slate-100 dark:border-slate-800 max-h-[90vh] overflow-auto">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4">
              {editId ? "Xodimni tahrirlash" : "Yangi xodim qo'shish"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                placeholder="Ism Familiya *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
              />
              <input
                placeholder="Telefon raqam"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
              />
              <input
                placeholder="Login *"
                value={form.login}
                onChange={(e) => setForm({ ...form, login: e.target.value })}
                required
                className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
              />
              <input
                type="password"
                placeholder={editId ? "Yangi parol (o'zgartirmasangiz bo'sh qoldiring)" : "Parol *"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required={!editId}
                className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
              />
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm transition"
                >
                  Bekor
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 text-sm disabled:opacity-60 transition"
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
