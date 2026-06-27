"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

interface TenantAdmin {
  id: number;
  name: string;
  login: string;
  isActive: boolean;
}

interface Tenant {
  id: number;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: string;
  users: TenantAdmin[];
  _count: { users: number; tables: number; products: number; orders: number };
}

interface NewTenantForm {
  name: string;
  slug: string;
  adminLogin: string;
  adminPassword: string;
}

const emptyForm: NewTenantForm = { name: "", slug: "", adminLogin: "admin", adminPassword: "" };

export default function DevPage() {
  const [authed, setAuthed] = useState(false);
  const [devPassword, setDevPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [form, setForm] = useState<NewTenantForm>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showPassFor, setShowPassFor] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/dev/tenants")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) { setAuthed(true); setTenants(d.data); }
      });
  }, []);

  async function handleDevLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginLoading(true);
    try {
      const res = await fetch("/api/dev/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: devPassword }),
      });
      const data = await res.json();
      if (!data.success) { toast.error("Parol noto'g'ri"); return; }
      setAuthed(true);
      loadTenants();
      toast.success("Developer paneliga xush kelibsiz!");
    } catch { toast.error("Xatolik"); }
    finally { setLoginLoading(false); }
  }

  async function loadTenants() {
    const res = await fetch("/api/dev/tenants");
    const data = await res.json();
    if (data.success) setTenants(data.data);
  }

  async function createTenant(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/dev/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!data.success) { toast.error(data.message); return; }
      toast.success(`"${form.name}" restorani yaratildi!`);
      setForm(emptyForm);
      setShowForm(false);
      loadTenants();
    } catch { toast.error("Xatolik"); }
    finally { setCreating(false); }
  }

  async function toggleTenant(id: number, isActive: boolean) {
    const res = await fetch(`/api/dev/tenants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    const data = await res.json();
    if (data.success) {
      toast.success(isActive ? "Restoran o'chirildi" : "Restoran yoqildi");
      loadTenants();
    }
  }

  // ---- Login sahifasi ----
  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="bg-gray-800 rounded-2xl p-8 w-full max-w-sm shadow-2xl border border-gray-700">
          <div className="text-center mb-6">
            <span className="text-4xl">⚙️</span>
            <h1 className="text-xl font-bold text-white mt-3">Developer Paneli</h1>
            <p className="text-gray-400 text-sm mt-1">Faqat tizim ishlab chiqaruvchisi uchun</p>
          </div>
          <form onSubmit={handleDevLogin} className="space-y-4">
            <input
              type="password"
              placeholder="Dev parol"
              value={devPassword}
              onChange={(e) => setDevPassword(e.target.value)}
              required
              className="w-full px-4 py-3 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500"
            />
            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition disabled:opacity-60"
            >
              {loginLoading ? "Kirish..." : "Kirish"}
            </button>
          </form>
          <div className="mt-4 text-center">
            <a href="/login" className="text-xs text-gray-500 hover:text-gray-400">← Asosiy login</a>
          </div>
        </div>
      </div>
    );
  }

  // ---- Dashboard ----
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 px-6 py-4 flex items-center justify-between border-b border-gray-700">
        <div className="flex items-center gap-3">
          <span className="text-2xl">⚙️</span>
          <div>
            <h1 className="text-xl font-bold">Developer Paneli</h1>
            <p className="text-gray-400 text-sm">Barcha restoranlarni boshqarish</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="bg-purple-700 text-purple-200 text-xs px-3 py-1 rounded-full font-medium">
            {tenants.length} ta restoran
          </span>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg font-medium text-sm transition"
          >
            + Yangi restoran
          </button>
          <a href="/login" className="text-sm text-gray-400 hover:text-white px-3 py-2 rounded-lg hover:bg-gray-700 transition">
            🚪 Chiqish
          </a>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {/* Yuqori statistika */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-gray-800 rounded-xl p-4 text-center border border-gray-700">
            <p className="text-gray-400 text-sm">Jami restoranlar</p>
            <p className="text-3xl font-bold text-purple-400 mt-1">{tenants.length}</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-4 text-center border border-gray-700">
            <p className="text-gray-400 text-sm">Faol</p>
            <p className="text-3xl font-bold text-green-400 mt-1">{tenants.filter((t) => t.isActive).length}</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-4 text-center border border-gray-700">
            <p className="text-gray-400 text-sm">To'xtatilgan</p>
            <p className="text-3xl font-bold text-red-400 mt-1">{tenants.filter((t) => !t.isActive).length}</p>
          </div>
        </div>

        {/* Restoranlar ro'yxati */}
        <div className="space-y-3">
          {tenants.map((t) => {
            const admin = t.users[0];
            return (
              <div
                key={t.id}
                className={`bg-gray-800 rounded-xl border p-5 transition ${
                  t.isActive ? "border-gray-700" : "border-red-900 opacity-60"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  {/* Chap — asosiy ma'lumot */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-2xl">🏪</span>
                      <div>
                        <h3 className="font-bold text-white text-lg leading-tight">{t.name}</h3>
                        <code className="text-xs bg-gray-700 text-purple-300 px-2 py-0.5 rounded mt-0.5 inline-block">
                          slug: {t.slug}
                        </code>
                      </div>
                      <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-medium ${
                        t.isActive ? "bg-green-900 text-green-300" : "bg-red-900 text-red-300"
                      }`}>
                        {t.isActive ? "Faol" : "To'xtatilgan"}
                      </span>
                    </div>

                    {/* Statistika */}
                    <div className="flex gap-4 text-sm text-gray-400">
                      <span>👥 {t._count.users} xodim</span>
                      <span>🪑 {t._count.tables} stol</span>
                      <span>🍽️ {t._count.products} taom</span>
                      <span>📝 {t._count.orders} buyurtma</span>
                      <span className="text-gray-500 text-xs">
                        📅 {new Date(t.createdAt).toLocaleDateString("uz-UZ")}
                      </span>
                    </div>
                  </div>

                  {/* O'ng — admin ma'lumoti */}
                  <div className="bg-gray-700/60 rounded-xl p-4 min-w-[220px] border border-gray-600">
                    <p className="text-xs text-gray-400 font-semibold uppercase mb-2">Admin akkaunt</p>
                    {admin ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-gray-400 text-xs w-14">Login:</span>
                          <code className="text-yellow-300 text-sm font-mono">{admin.login}</code>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-400 text-xs w-14">Holat:</span>
                          <span className={`text-xs ${admin.isActive ? "text-green-400" : "text-red-400"}`}>
                            {admin.isActive ? "✅ Aktiv" : "❌ Bloklangan"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-400 text-xs w-14">Kirish:</span>
                          <span className="text-gray-300 text-xs">
                            Restoran kodi: <code className="text-purple-300">{t.slug}</code>
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-gray-500 text-xs">Admin topilmadi</p>
                    )}
                  </div>
                </div>

                {/* Amallar */}
                <div className="flex gap-2 mt-4 pt-3 border-t border-gray-700">
                  <button
                    onClick={() => toggleTenant(t.id, t.isActive)}
                    className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                      t.isActive
                        ? "bg-red-900 hover:bg-red-800 text-red-200"
                        : "bg-green-900 hover:bg-green-800 text-green-200"
                    }`}
                  >
                    {t.isActive ? "⛔ To'xtatish" : "✅ Yoqish"}
                  </button>
                </div>
              </div>
            );
          })}

          {tenants.length === 0 && (
            <div className="text-center py-16 text-gray-500">
              <p className="text-5xl mb-3">🏪</p>
              <p className="text-lg">Hali restoran qo'shilmagan</p>
              <button
                onClick={() => setShowForm(true)}
                className="mt-4 px-5 py-2 bg-purple-700 hover:bg-purple-600 text-white rounded-lg text-sm"
              >
                + Birinchi restoranni qo'shish
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Yangi restoran modali */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-2xl shadow-2xl p-6 w-full max-w-md border border-gray-700">
            <h2 className="text-lg font-bold text-white mb-5">🏪 Yangi restoran qo'shish</h2>
            <form onSubmit={createTenant} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Restoran nomi *</label>
                <input
                  placeholder="masalan: Lavashxona"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="w-full px-3 py-2.5 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Restoran kodi * <span className="text-gray-500 font-normal">— faqat kichik harf va chiziqcha</span>
                </label>
                <input
                  placeholder="masalan: lavashxona"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
                  required
                  className="w-full px-3 py-2.5 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm font-mono"
                />
                {form.slug && (
                  <p className="text-xs text-gray-500 mt-1">
                    Login: restoran kodi = <code className="text-purple-400">{form.slug}</code>
                  </p>
                )}
              </div>

              <div className="bg-gray-700/50 rounded-xl p-4 border border-gray-600">
                <p className="text-xs text-gray-300 font-semibold mb-3">👤 Admin akkaunt (siz berasiz)</p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Admin login *</label>
                    <input
                      placeholder="admin"
                      value={form.adminLogin}
                      onChange={(e) => setForm({ ...form, adminLogin: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Admin parol *</label>
                    <input
                      type="password"
                      placeholder="kuchli parol kiriting"
                      value={form.adminPassword}
                      onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                      required
                      minLength={6}
                      className="w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => { setShowForm(false); setForm(emptyForm); }}
                  className="flex-1 py-2.5 border border-gray-600 rounded-lg text-gray-300 hover:bg-gray-700 text-sm transition"
                >
                  Bekor
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 py-2.5 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-500 text-sm disabled:opacity-60 transition"
                >
                  {creating ? "Yaratilmoqda..." : "✅ Yaratish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
