"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Table, Order, PaymentType } from "@/types";
import toast from "react-hot-toast";

const PAYMENT_TYPES: { value: PaymentType; label: string; icon: string }[] = [
  { value: "CASH", label: "Naqd", icon: "💵" },
  { value: "CARD", label: "Karta", icon: "💳" },
  { value: "CLICK", label: "Click", icon: "📱" },
  { value: "PAYME", label: "Payme", icon: "📲" },
];

function fmt(n: number) { return n.toLocaleString("uz-UZ") + " so'm"; }

interface ReceiptData {
  orderId: number;
  label: string;
  waiterName: string;
  items: { name: string; quantity: number; total: number }[];
  total: number;
  paymentType: string;
  date: string;
  receiptNo: string;
}

export default function CashierPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [takeawayOrders, setTakeawayOrders] = useState<Order[]>([]);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [tableOrders, setTableOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<"tables" | "takeaway">("tables");
  const [paymentType, setPaymentType] = useState<PaymentType>("CASH");

  // Alohida to'lov uchun tanlangan zakas
  const [payingOrder, setPayingOrder] = useState<Order | null>(null);
  // Hammasi birga to'lash
  const [payingAll, setPayingAll] = useState(false);

  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  useEffect(() => {
    loadAll();
    const interval = setInterval(loadAll, 10000);
    return () => clearInterval(interval);
  }, []);

  async function loadAll() {
    try {
      const [tbls, takeaway] = await Promise.all([
        api.get<Table[]>("/tables"),
        api.get<Order[]>("/orders?orderType=TAKEAWAY&status=NEW,PREPARING,READY,DELIVERED"),
      ]);
      setTables(tbls);
      setTakeawayOrders(takeaway);
    } catch { toast.error("Ma'lumotlar yuklanmadi"); }
  }

  async function selectTable(table: Table) {
    setSelectedTable(table);
    setPayingOrder(null);
    setPayingAll(false);
    try {
      const data = await api.get<Order[]>(`/orders?tableId=${table.id}&status=NEW,PREPARING,READY,DELIVERED`);
      setTableOrders(data);
    } catch { toast.error("Buyurtmalar yuklanmadi"); }
  }

  // Bitta zakas to'lash
  async function paySingle(order: Order, label: string) {
    setLoading(true);
    try {
      await api.post("/payments", { orderId: order.id, paymentType });
      const items = order.items.map((i) => ({
        name: i.product?.name || "—", quantity: i.quantity, total: i.totalPrice,
      }));
      setReceipt({
        orderId: order.id, label,
        waiterName: order.waiter?.name || "—",
        items, total: order.totalAmount,
        paymentType: PAYMENT_TYPES.find((p) => p.value === paymentType)?.label || paymentType,
        date: new Date().toLocaleString("uz-UZ"),
        receiptNo: `CHK-${Date.now()}`,
      });
      toast.success("To'lov muvaffaqiyatli!");
      setPayingOrder(null);
      setPayingAll(false);
      // Refresh
      if (selectedTable) await selectTable(selectedTable);
      loadAll();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "To'lovda xatolik");
    } finally { setLoading(false); }
  }

  // Stoldagi barcha zakaslani to'lash
  async function payAll() {
    if (!selectedTable || tableOrders.length === 0) return;
    setLoading(true);
    try {
      for (const order of tableOrders) {
        await api.post("/payments", { orderId: order.id, paymentType });
      }
      const allItems: { name: string; quantity: number; total: number }[] = [];
      tableOrders.forEach((o) => o.items.forEach((item) => {
        const ex = allItems.find((i) => i.name === item.product?.name);
        if (ex) { ex.quantity += item.quantity; ex.total += item.totalPrice; }
        else allItems.push({ name: item.product?.name || "—", quantity: item.quantity, total: item.totalPrice });
      }));
      const total = tableOrders.reduce((s, o) => s + o.totalAmount, 0);
      setReceipt({
        orderId: tableOrders[0].id,
        label: `${selectedTable.number}-stol (barcha)`,
        waiterName: "—",
        items: allItems, total,
        paymentType: PAYMENT_TYPES.find((p) => p.value === paymentType)?.label || paymentType,
        date: new Date().toLocaleString("uz-UZ"),
        receiptNo: `CHK-${Date.now()}`,
      });
      toast.success("Barcha to'lovlar amalga oshirildi!");
      setTableOrders([]);
      setSelectedTable(null);
      setPayingAll(false);
      loadAll();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "To'lovda xatolik");
    } finally { setLoading(false); }
  }

  const busyTables = tables.filter((t) => t.status === "BUSY");
  const freeTables = tables.filter((t) => t.status === "FREE");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Kassir</h1>

      {/* Statistika */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm text-center border-l-4 border-red-400">
          <p className="text-gray-500 text-sm">Band stollar</p>
          <p className="text-3xl font-bold text-red-600">{busyTables.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm text-center border-l-4 border-green-400">
          <p className="text-gray-500 text-sm">Bo'sh stollar</p>
          <p className="text-3xl font-bold text-green-600">{freeTables.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm text-center border-l-4 border-amber-400">
          <p className="text-gray-500 text-sm">Olib ketish</p>
          <p className="text-3xl font-bold text-amber-600">{takeawayOrders.length}</p>
        </div>
      </div>

      <div className="flex gap-6">
        {/* CHAP — stollar */}
        <div className="flex-1 min-w-0">
          {/* Tab */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => { setActiveTab("tables"); setSelectedTable(null); setTableOrders([]); setPayingOrder(null); setPayingAll(false); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeTab === "tables" ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-100 border"}`}
            >
              🪑 Stollar ({busyTables.length} band)
            </button>
            <button
              onClick={() => { setActiveTab("takeaway"); setSelectedTable(null); setTableOrders([]); setPayingOrder(null); setPayingAll(false); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition relative ${activeTab === "takeaway" ? "bg-amber-500 text-white" : "bg-white text-gray-600 hover:bg-gray-100 border"}`}
            >
              🛍️ Olib ketish
              {takeawayOrders.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                  {takeawayOrders.length}
                </span>
              )}
            </button>
          </div>

          {activeTab === "tables" ? (
            busyTables.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center text-gray-400 shadow-sm">
                <p className="text-3xl mb-2">✅</p>
                <p>Barcha stollar bo'sh</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                {busyTables.map((t) => (
                  <button key={t.id} onClick={() => selectTable(t)}
                    className={`p-4 rounded-xl text-center transition hover:scale-105 ${
                      selectedTable?.id === t.id
                        ? "bg-blue-600 text-white shadow-lg scale-105"
                        : "bg-white border-2 border-red-200 shadow-sm hover:border-blue-400"
                    }`}
                  >
                    <p className="text-2xl mb-1">🪑</p>
                    <p className="font-bold">{t.number}-stol</p>
                    <p className={`text-xs mt-0.5 ${selectedTable?.id === t.id ? "text-blue-200" : "text-red-500"}`}>Band</p>
                  </button>
                ))}
              </div>
            )
          ) : (
            /* Takeaway */
            takeawayOrders.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center text-gray-400 shadow-sm">
                <p className="text-3xl mb-2">🛍️</p>
                <p>Olib ketish buyurtmasi yo'q</p>
              </div>
            ) : (
              <div className="space-y-3">
                {takeawayOrders.map((order) => (
                  <div key={order.id} className="bg-white rounded-xl p-4 shadow-sm border border-amber-100">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-0.5 rounded-full">
                          🛍️ #{order.id}
                        </span>
                        <span className="text-xs text-gray-500">{order.waiter?.name}</span>
                      </div>
                      <span className="text-sm font-bold text-amber-600">{fmt(order.totalAmount)}</span>
                    </div>
                    <ul className="text-xs text-gray-500 space-y-0.5 mb-3">
                      {order.items.map((item) => (
                        <li key={item.id}>{item.product?.name} × {item.quantity}</li>
                      ))}
                    </ul>
                    <button
                      onClick={() => { setPayingOrder(order); setPayingAll(false); }}
                      className="w-full py-2 bg-amber-500 text-white rounded-lg text-sm font-semibold hover:bg-amber-600 transition"
                    >
                      💵 To'lash — {fmt(order.totalAmount)}
                    </button>
                  </div>
                ))}
              </div>
            )
          )}

          {/* Stol tanlanganida — zakaslari ro'yxati */}
          {selectedTable && tableOrders.length > 0 && (
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-800">
                  {selectedTable.number}-stol — {tableOrders.length} ta zakas
                </h3>
                <button
                  onClick={() => setPayingAll(true)}
                  className="px-3 py-1.5 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 transition"
                >
                  Hammasi birda to'lash
                </button>
              </div>
              <p className="text-xs text-gray-400">
                Har bir mijoz o'z zakasini alohida to'lashi mumkin 👇
              </p>

              {tableOrders.map((order, i) => (
                <div key={order.id} className={`bg-white rounded-xl border-2 shadow-sm overflow-hidden ${payingOrder?.id === order.id ? "border-blue-500" : "border-gray-100"}`}>
                  {/* Zakas header */}
                  <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 bg-indigo-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                        {i + 1}
                      </span>
                      <span className="font-semibold text-gray-800 text-sm">Zakas #{order.id}</span>
                      <span className="text-xs text-gray-400">· {order.waiter?.name}</span>
                    </div>
                    <span className="font-bold text-indigo-600">{fmt(order.totalAmount)}</span>
                  </div>
                  {/* Taomlar */}
                  <div className="px-4 py-2">
                    <ul className="text-xs text-gray-600 space-y-0.5 mb-3">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between">
                          <span>{item.product?.name} × {item.quantity}</span>
                          <span className="text-gray-400">{fmt(item.totalPrice)}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => { setPayingOrder(order); setPayingAll(false); }}
                      className="w-full py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
                    >
                      💵 Bu zakasni to'lash
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* O'NG — To'lov paneli */}
        {(payingOrder || payingAll) && (
          <div className="w-72 flex-shrink-0">
            <div className="bg-white rounded-xl shadow-sm p-5 sticky top-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-800">
                  {payingAll
                    ? `${selectedTable?.number}-stol (barcha)`
                    : payingOrder?.orderType === "TAKEAWAY"
                      ? "🛍️ Olib ketish"
                      : `Zakas #${payingOrder?.id}`}
                </h2>
                <button onClick={() => { setPayingOrder(null); setPayingAll(false); }}
                  className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 text-lg">
                  ×
                </button>
              </div>

              {/* Taomlar ro'yxati */}
              <ul className="space-y-1.5 mb-3 max-h-48 overflow-y-auto">
                {payingAll
                  ? tableOrders.flatMap((o) => o.items.map((item) => (
                    <li key={item.id} className="flex justify-between text-sm">
                      <span className="text-gray-700">{item.product?.name} × {item.quantity}</span>
                      <span className="font-medium text-gray-600">{fmt(item.totalPrice)}</span>
                    </li>
                  )))
                  : payingOrder?.items.map((item) => (
                    <li key={item.id} className="flex justify-between text-sm">
                      <span className="text-gray-700">{item.product?.name} × {item.quantity}</span>
                      <span className="font-medium text-gray-600">{fmt(item.totalPrice)}</span>
                    </li>
                  ))
                }
              </ul>

              {/* Jami */}
              <div className="border-t pt-3 mb-4">
                <div className="flex justify-between font-bold text-lg">
                  <span>JAMI:</span>
                  <span className="text-blue-600">
                    {fmt(payingAll
                      ? tableOrders.reduce((s, o) => s + o.totalAmount, 0)
                      : payingOrder?.totalAmount || 0
                    )}
                  </span>
                </div>
              </div>

              {/* To'lov turi */}
              <p className="text-sm font-medium text-gray-700 mb-2">To'lov turi:</p>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {PAYMENT_TYPES.map((pt) => (
                  <button key={pt.value} onClick={() => setPaymentType(pt.value)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition ${
                      paymentType === pt.value ? "bg-blue-600 text-white border-blue-600" : "border-gray-200 hover:border-blue-300"
                    }`}
                  >
                    <span>{pt.icon}</span><span>{pt.label}</span>
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  if (payingAll) {
                    payAll();
                  } else if (payingOrder) {
                    const label = payingOrder.orderType === "TAKEAWAY"
                      ? "🛍️ Olib ketish"
                      : selectedTable ? `${selectedTable.number}-stol` : "—";
                    paySingle(payingOrder, label);
                  }
                }}
                disabled={loading}
                className="w-full py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition disabled:opacity-60 text-base"
              >
                {loading ? "To'lanmoqda..." : "✅ To'lash"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Chek modali */}
      {receipt && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-80 font-mono">
            <div className="text-center mb-4">
              <p className="text-xl font-bold">🍽️ POS TIZIMI</p>
              <p className="text-xs text-gray-500 mt-1">{receipt.date}</p>
              <p className="text-xs text-gray-400">Chek: {receipt.receiptNo}</p>
            </div>
            <div className="border-t border-b border-dashed py-3 mb-3 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-500">Joy:</span>
                <span className="font-semibold">{receipt.label}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Ofitsiant:</span>
                <span>{receipt.waiterName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">To'lov:</span>
                <span>{receipt.paymentType}</span>
              </div>
            </div>
            <ul className="text-sm space-y-1 mb-3">
              {receipt.items.map((item, i) => (
                <li key={i} className="flex justify-between">
                  <span>{item.name} × {item.quantity}</span>
                  <span>{fmt(item.total)}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-dashed pt-3 mb-4">
              <div className="flex justify-between font-bold text-lg">
                <span>JAMI:</span><span>{fmt(receipt.total)}</span>
              </div>
            </div>
            <div className="text-center text-xs text-gray-400 mb-4">
              <p>Tashrifingiz uchun rahmat! 🙏</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => window.print()} className="flex-1 py-2 border rounded-lg text-sm hover:bg-gray-50">
                🖨️ Chop etish
              </button>
              <button onClick={() => setReceipt(null)} className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
