"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import toast from "react-hot-toast";

interface Stats {
  totalOrders: number;
  paidOrders: number;
  totalRevenue: number;
  tableStatus: { free: number; busy: number };
  topProducts: Array<{ productId: number; _sum: { quantity: number | null }; product?: { name: string } }>;
  waiterStats: Array<{ waiterId: number; _count: { id: number }; _sum: { totalAmount: number | null }; waiter?: { name: string } }>;
}

function fmt(n: number) {
  return n.toLocaleString("uz-UZ") + " so'm";
}

const PERIOD_LABELS = { day: "Bugun", week: "Bu hafta", month: "Bu oy" } as const;
type Period = keyof typeof PERIOD_LABELS;

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<Stats | null>(null);
  const [period, setPeriod] = useState<Period>("day");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get<Stats>(`/statistics?period=${period}`)
      .then(setStats)
      .catch(() => toast.error("Statistika yuklanmadi"))
      .finally(() => setLoading(false));
  }, [period]);

  const now = new Date();
  const greeting =
    now.getHours() < 12 ? "Xayrli tong" :
    now.getHours() < 17 ? "Xayrli kun" : "Xayrli kech";

  return (
    <div className="space-y-6 max-w-7xl mx-auto">

      {/* ── Greeting ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
            {greeting}, {user?.name?.split(" ")[0]} 👋
          </h1>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-0.5">
            {now.toLocaleDateString("uz-UZ", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>

        {/* Period tabs */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-1 gap-1">
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                period === p
                  ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              }`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-indigo-200 dark:border-indigo-900 border-t-indigo-600 animate-spin" />
            <p className="text-slate-400 text-sm">Yuklanmoqda...</p>
          </div>
        </div>
      ) : stats ? (
        <>
          {/* ── Stat Cards ── */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              label="Jami buyurtmalar"
              value={stats.totalOrders}
              sub={`${stats.paidOrders} ta to'langan`}
              gradient="from-indigo-500 to-violet-600"
              icon={<OrderIcon />}
            />
            <StatCard
              label="Daromad"
              value={fmt(stats.totalRevenue)}
              sub={PERIOD_LABELS[period] + " jami"}
              gradient="from-emerald-500 to-teal-600"
              icon={<MoneyIcon />}
            />
            <StatCard
              label="Band stollar"
              value={`${stats.tableStatus.busy} / ${stats.tableStatus.free + stats.tableStatus.busy}`}
              sub={`${stats.tableStatus.free} ta bo'sh`}
              gradient="from-amber-500 to-orange-600"
              icon={<TableIcon />}
            />
            <StatCard
              label="To'lov foizi"
              value={
                stats.totalOrders > 0
                  ? Math.round((stats.paidOrders / stats.totalOrders) * 100) + "%"
                  : "—"
              }
              sub="To'langan nisbat"
              gradient="from-rose-500 to-pink-600"
              icon={<PercentIcon />}
            />
          </div>

          {/* ── Bottom cards ── */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {/* Top products */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <h2 className="font-semibold text-slate-800 dark:text-white text-sm">Top mahsulotlar</h2>
              </div>
              <div className="p-6">
                {stats.topProducts.length === 0 ? (
                  <EmptyState text="Hali buyurtma yo'q" />
                ) : (
                  <ul className="space-y-3">
                    {stats.topProducts.map((p, i) => (
                      <li key={p.productId} className="flex items-center gap-3">
                        <span className={`
                          w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0
                          ${i === 0 ? "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" :
                            i === 1 ? "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400" :
                            i === 2 ? "bg-orange-100 text-orange-500 dark:bg-orange-900/30 dark:text-orange-400" :
                            "bg-slate-50 text-slate-400 dark:bg-slate-800 dark:text-slate-500"}
                        `}>
                          {i + 1}
                        </span>
                        <span className="flex-1 text-sm text-slate-700 dark:text-slate-300 font-medium truncate">
                          {p.product?.name || "—"}
                        </span>
                        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-lg">
                          {p._sum.quantity} dona
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Waiter stats */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-400" />
                <h2 className="font-semibold text-slate-800 dark:text-white text-sm">Ofitsiant natijalari</h2>
              </div>
              <div className="p-6">
                {stats.waiterStats.length === 0 ? (
                  <EmptyState text="Hali buyurtma yo'q" />
                ) : (
                  <ul className="space-y-3">
                    {stats.waiterStats.map((w, i) => {
                      const colors = [
                        "from-indigo-500 to-violet-600",
                        "from-emerald-500 to-teal-600",
                        "from-amber-500 to-orange-500",
                        "from-rose-500 to-pink-600",
                      ];
                      return (
                        <li key={w.waiterId} className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${colors[i % colors.length]} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                            {w.waiter?.name?.[0]?.toUpperCase() || "?"}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 truncate">
                              {w.waiter?.name}
                            </p>
                            <p className="text-xs text-slate-400 dark:text-slate-500">
                              {w._count.id} ta buyurtma
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                              {fmt(w._sum.totalAmount || 0)}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function StatCard({ label, value, sub, gradient, icon }: {
  label: string; value: string | number; sub: string; gradient: string; icon: React.ReactNode;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-5 overflow-hidden relative">
      {/* Bg accent */}
      <div className={`absolute -top-4 -right-4 w-20 h-20 rounded-full bg-gradient-to-br ${gradient} opacity-10`} />
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white shadow-md`}>
          {icon}
        </div>
      </div>
      <p className="text-2xl font-bold text-slate-800 dark:text-white leading-tight">{value}</p>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">{label}</p>
      <p className="text-[11px] text-slate-400 dark:text-slate-600 mt-0.5">{sub}</p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 gap-2">
      <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center">
        <span className="text-2xl opacity-40">📊</span>
      </div>
      <p className="text-sm text-slate-400 dark:text-slate-600">{text}</p>
    </div>
  );
}

function OrderIcon() {
  return <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>;
}
function MoneyIcon() {
  return <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>;
}
function TableIcon() {
  return <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="4" rx="1"/><path d="M5 7v12M19 7v12M8 19h8"/></svg>;
}
function PercentIcon() {
  return <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>;
}
