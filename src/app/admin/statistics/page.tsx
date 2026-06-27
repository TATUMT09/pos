"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import toast from "react-hot-toast";

interface Stats {
  period: string;
  totalOrders: number;
  paidOrders: number;
  totalRevenue: number;
  tableStatus: { free: number; busy: number };
  topProducts: Array<{ productId: number; _sum: { quantity: number | null }; product?: { name: string } }>;
  waiterStats: Array<{ waiterId: number; _count: { id: number }; _sum: { totalAmount: number | null }; waiter?: { name: string } }>;
}

function fmt(n: number) { return n.toLocaleString("uz-UZ") + " so'm"; }

const PERIOD_LABELS = { day: "Bugun", week: "Bu hafta", month: "Bu oy" } as const;
type Period = keyof typeof PERIOD_LABELS;

const GRAD = [
  "from-indigo-500 to-violet-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-500",
  "from-rose-500 to-pink-600",
  "from-sky-500 to-blue-600",
];

export default function StatisticsPage() {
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

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Statistika</h1>
          <p className="text-slate-400 text-sm mt-0.5">Restoran ko'rsatkichlari</p>
        </div>
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-1 gap-1">
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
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

      {loading || !stats ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-10 h-10 rounded-full border-2 border-indigo-200 border-t-indigo-600 animate-spin" />
        </div>
      ) : (
        <>
          {/* Asosiy ko'rsatkichlar */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { label: "Jami buyurtmalar", value: stats.totalOrders, sub: `${stats.paidOrders} to'langan`, grad: "from-indigo-500 to-violet-600" },
              { label: "Daromad", value: fmt(stats.totalRevenue), sub: PERIOD_LABELS[period], grad: "from-emerald-500 to-teal-600" },
              { label: "Band stollar", value: `${stats.tableStatus.busy}/${stats.tableStatus.free + stats.tableStatus.busy}`, sub: `${stats.tableStatus.free} bo'sh`, grad: "from-amber-500 to-orange-500" },
              { label: "To'lov foizi", value: stats.totalOrders > 0 ? Math.round((stats.paidOrders / stats.totalOrders) * 100) + "%" : "—", sub: "To'langan nisbat", grad: "from-rose-500 to-pink-600" },
            ].map((s) => (
              <div key={s.label} className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden">
                <div className={`absolute -top-4 -right-4 w-20 h-20 rounded-full bg-gradient-to-br ${s.grad} opacity-10`} />
                <p className="text-2xl font-bold text-slate-800 dark:text-white">{s.value}</p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">{s.label}</p>
                <p className="text-[11px] text-slate-400 dark:text-slate-600 mt-0.5">{s.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {/* Top mahsulotlar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <h2 className="font-semibold text-slate-800 dark:text-white text-sm">Eng ko'p sotilgan taomlar</h2>
              </div>
              <div className="p-6">
                {stats.topProducts.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-6">Ma'lumot yo'q</p>
                ) : (
                  <div className="space-y-4">
                    {stats.topProducts.map((p, i) => {
                      const max = stats.topProducts[0]._sum.quantity || 1;
                      const pct = Math.round(((p._sum.quantity || 0) / max) * 100);
                      const medals = ["🥇", "🥈", "🥉"];
                      return (
                        <div key={p.productId}>
                          <div className="flex justify-between text-sm mb-1.5">
                            <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                              <span>{medals[i] || `#${i + 1}`}</span>
                              {p.product?.name}
                            </span>
                            <span className="text-slate-400 dark:text-slate-500 text-xs font-semibold">{p._sum.quantity} dona</span>
                          </div>
                          <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${
                                i === 0 ? "from-amber-400 to-yellow-500" :
                                i === 1 ? "from-slate-400 to-slate-500" :
                                i === 2 ? "from-orange-400 to-orange-500" :
                                "from-indigo-400 to-indigo-500"
                              }`}
                              style={{ width: `${pct}%`, transition: "width 0.5s ease" }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Ofitsiant reytingi */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-400" />
                <h2 className="font-semibold text-slate-800 dark:text-white text-sm">Ofitsiant reytingi</h2>
              </div>
              <div className="p-6">
                {stats.waiterStats.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-6">Ma'lumot yo'q</p>
                ) : (
                  <div className="space-y-3">
                    {stats.waiterStats.map((w, i) => {
                      const maxOrders = stats.waiterStats[0]._count.id;
                      const pct = Math.round((w._count.id / maxOrders) * 100);
                      return (
                        <div key={w.waiterId} className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3">
                          <div className="flex items-center gap-3 mb-2">
                            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${GRAD[i % GRAD.length]} flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>
                              {w.waiter?.name?.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-slate-700 dark:text-slate-300 text-sm truncate">{w.waiter?.name}</p>
                              <p className="text-xs text-slate-400">{w._count.id} ta buyurtma</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{fmt(w._sum.totalAmount || 0)}</p>
                              {i === 0 && <p className="text-[10px] text-amber-500">🏆 Lider</p>}
                            </div>
                          </div>
                          <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${GRAD[i % GRAD.length]}`}
                              style={{ width: `${pct}%`, transition: "width 0.5s ease" }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
