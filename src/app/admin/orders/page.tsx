"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Order, OrderStatus } from "@/types";
import toast from "react-hot-toast";

const STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: "Yangi", PREPARING: "Tayyorlanmoqda", READY: "Tayyor",
  DELIVERED: "Yetkazildi", PAID: "To'langan",
};
const STATUS_COLORS: Record<OrderStatus, string> = {
  NEW: "bg-blue-100 text-blue-700",
  PREPARING: "bg-yellow-100 text-yellow-700",
  READY: "bg-green-100 text-green-700",
  DELIVERED: "bg-purple-100 text-purple-700",
  PAID: "bg-gray-100 text-gray-600",
};

function fmt(n: number) { return n.toLocaleString("uz-UZ") + " so'm"; }

function tableLabel(o: Order) {
  if (o.orderType === "TAKEAWAY") return "🛍️ Olib ketish";
  return o.table?.number ? `${o.table.number}-stol` : "—";
}

interface WaiterGroup {
  waiterId: number;
  waiterName: string;
  orders: Order[];
  totalAmount: number;
  paidCount: number;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [selected, setSelected] = useState<Order | null>(null);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  useEffect(() => { loadOrders(); }, [date]);

  async function loadOrders() {
    try {
      const data = await api.get<Order[]>(`/orders?date=${date}`);
      setOrders(data);
      // Barcha waiterlarni avval ochiq qilib qo'yamiz
      const ids = new Set(data.map((o) => o.waiterId));
      setExpanded(ids);
    } catch {
      toast.error("Buyurtmalar yuklanmadi");
    }
  }

  function toggleExpand(waiterId: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(waiterId)) next.delete(waiterId);
      else next.add(waiterId);
      return next;
    });
  }

  // Waiter bo'yicha guruhlash
  const groups: WaiterGroup[] = [];
  orders.forEach((o) => {
    const existing = groups.find((g) => g.waiterId === o.waiterId);
    if (existing) {
      existing.orders.push(o);
      existing.totalAmount += o.totalAmount;
      if (o.status === "PAID") existing.paidCount++;
    } else {
      groups.push({
        waiterId: o.waiterId,
        waiterName: o.waiter?.name || "Noma'lum",
        orders: [o],
        totalAmount: o.totalAmount,
        paidCount: o.status === "PAID" ? 1 : 0,
      });
    }
  });
  // Eng ko'p buyurtma olgan birinchi
  groups.sort((a, b) => b.orders.length - a.orders.length);

  const totalRevenue = orders.filter((o) => o.status === "PAID").reduce((s, o) => s + o.totalAmount, 0);
  const paidCount = orders.filter((o) => o.status === "PAID").length;
  const takeawayCount = orders.filter((o) => o.orderType === "TAKEAWAY").length;

  const GRAD_COLORS = [
    "from-indigo-500 to-violet-600",
    "from-emerald-500 to-teal-600",
    "from-amber-500 to-orange-500",
    "from-rose-500 to-pink-600",
    "from-sky-500 to-blue-600",
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Buyurtmalar tarixi</h1>
          <p className="text-sm text-slate-400 mt-0.5">{groups.length} ta ofitsiant · {orders.length} ta buyurtma</p>
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300"
        />
      </div>

      {/* Statistika kartalar */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Jami buyurtma", value: orders.length, color: "text-indigo-600 dark:text-indigo-400" },
          { label: "To'langan", value: paidCount, color: "text-emerald-600 dark:text-emerald-400" },
          { label: "Olib ketish", value: takeawayCount, color: "text-amber-600 dark:text-amber-400" },
          { label: "Daromad", value: fmt(totalRevenue), color: "text-green-600 dark:text-green-400" },
        ].map((s) => (
          <div key={s.label} className="bg-white dark:bg-slate-900 rounded-xl p-4 shadow-sm border border-slate-100 dark:border-slate-800 text-center">
            <p className="text-xs text-slate-400 dark:text-slate-500">{s.label}</p>
            <p className={`text-xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Ofitsiantlar guruhlangan */}
      {orders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl p-12 text-center border border-slate-100 dark:border-slate-800">
          <p className="text-4xl mb-3">📝</p>
          <p className="text-slate-400">Bu kun buyurtma yo'q</p>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((g, gi) => {
            const isOpen = expanded.has(g.waiterId);
            return (
              <div key={g.waiterId} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
                {/* Ofitsiant header — bir marta yoziladi */}
                <button
                  onClick={() => toggleExpand(g.waiterId)}
                  className="w-full flex items-center gap-4 px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition text-left"
                >
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${GRAD_COLORS[gi % GRAD_COLORS.length]} flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-md`}>
                    {g.waiterName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-slate-800 dark:text-white">{g.waiterName}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-slate-400">{g.orders.length} ta buyurtma</span>
                      <span className="text-xs text-emerald-500 font-medium">
                        {g.paidCount} to'langan
                      </span>
                      {g.orders.some((o) => o.orderType === "TAKEAWAY") && (
                        <span className="text-xs text-amber-500">🛍️ olib ketish bor</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">{fmt(g.totalAmount)}</p>
                    <p className="text-xs text-slate-400 mt-0.5">jami summa</p>
                  </div>
                  <span className={`text-slate-400 text-lg transition-transform duration-200 ml-2 ${isOpen ? "rotate-180" : ""}`}>
                    ▾
                  </span>
                </button>

                {/* Buyurtmalar ro'yxati */}
                {isOpen && (
                  <div className="border-t border-slate-100 dark:border-slate-800 divide-y divide-slate-50 dark:divide-slate-800">
                    {g.orders.map((o) => (
                      <div
                        key={o.id}
                        onClick={() => setSelected(o)}
                        className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/30 cursor-pointer transition"
                      >
                        <span className="text-xs text-slate-400 w-10">#{o.id}</span>
                        <span className="text-sm font-medium text-slate-600 dark:text-slate-400 w-28">
                          {tableLabel(o)}
                        </span>
                        <span className="text-xs text-slate-400 flex-1">
                          {o.items.length} ta taom
                          {o.note && <span className="ml-2 text-yellow-500">📝 izoh bor</span>}
                        </span>
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{fmt(o.totalAmount)}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[o.status]}`}>
                          {STATUS_LABELS[o.status]}
                        </span>
                        <span className="text-xs text-slate-400 w-14 text-right">
                          {new Date(o.createdAt).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Detail modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setSelected(null)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-6 w-full max-w-md border border-slate-100 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-slate-800 dark:text-white">Buyurtma #{selected.id}</h2>
                <p className="text-xs text-slate-400 mt-0.5">{new Date(selected.createdAt).toLocaleString("uz-UZ")}</p>
              </div>
              <button onClick={() => setSelected(null)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 text-xl">×</button>
            </div>

            <div className="space-y-2 text-sm mb-4 bg-slate-50 dark:bg-slate-800 rounded-xl p-3">
              <div className="flex justify-between">
                <span className="text-slate-500">Joy:</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">{tableLabel(selected)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ofitsiant:</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">{selected.waiter?.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Holat:</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[selected.status]}`}>
                  {STATUS_LABELS[selected.status]}
                </span>
              </div>
            </div>

            {selected.note && (
              <div className="flex items-start gap-2 bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-xl px-3 py-2.5 mb-4">
                <span className="text-yellow-500">📝</span>
                <p className="text-sm text-yellow-700 dark:text-yellow-300">{selected.note}</p>
              </div>
            )}

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
              <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-2 text-sm">Taomlar:</h3>
              <ul className="space-y-1.5">
                {selected.items.map((item) => (
                  <li key={item.id} className="flex justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">{item.product?.name} × {item.quantity}</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">{fmt(item.totalPrice)}</span>
                  </li>
                ))}
              </ul>
              <div className="border-t border-slate-100 dark:border-slate-800 mt-3 pt-2 flex justify-between font-bold">
                <span className="text-slate-700 dark:text-slate-300">Jami:</span>
                <span className="text-indigo-600 dark:text-indigo-400">{fmt(selected.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
