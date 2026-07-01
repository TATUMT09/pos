"use client";
import { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";
import { Order, OrderItem, OrderStatus } from "@/types";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import toast from "react-hot-toast";

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  NEW: "PREPARING",
  PREPARING: "READY",
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: "Yangi", PREPARING: "Tayyorlanmoqda", READY: "Tayyor",
  DELIVERED: "Yetkazildi", PAID: "To'langan",
};

const STATUS_COLORS: Record<OrderStatus, string> = {
  NEW: "bg-blue-500", PREPARING: "bg-yellow-500", READY: "bg-green-500",
  DELIVERED: "bg-purple-500", PAID: "bg-gray-400",
};

function formatTime(dateStr: string) {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  return `${Math.floor(diff / 3600)}h`;
}

function tableLabel(order: Order) {
  if (order.orderType === "TAKEAWAY") return "🛍️ Olib ketish";
  return order.table?.number ? `${order.table.number}-stol` : "—";
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ── Oshpaz faqat taomlarni ko'radi — ichimliklar oshxonaga tegishli emas ──
// Backend order.items ichida product.category kelmaydi, shuning uchun
// alohida yuklangan productId -> categoryName xaritasidan foydalanamiz.
function isDrinkItem(item: OrderItem, categoryMap: Map<number, string>) {
  const productId = item.product?.id;
  const catName = (productId !== undefined ? categoryMap.get(productId) : "")?.toLowerCase() || "";
  return catName.includes("ichimlik");
}

function getFoodItems(order: Order, categoryMap: Map<number, string>) {
  return order.items.filter((i) => !isDrinkItem(i, categoryMap));
}

// Taomlarni kategoriya bo'yicha guruhlash (masalan "1-Taom", "2-taom", "Salatlar")
function groupByCategory(items: OrderItem[], categoryMap: Map<number, string>) {
  const groups = new Map<string, OrderItem[]>();
  items.forEach((item) => {
    const cat = (item.product?.id !== undefined ? categoryMap.get(item.product.id) : null) || "Boshqa";
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat)!.push(item);
  });
  return Array.from(groups.entries());
}

interface ReadyModal {
  order: Order;
  prepared: Set<number>; // OrderItem id lar
}

interface Receipt {
  order: Order;
  cookName: string;
  readyAt: Date;
  preparedItems: OrderItem[];
  skippedItems: OrderItem[];
}

export default function KitchenPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [readyModal, setReadyModal] = useState<ReadyModal | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const lastOrderIdsRef = useRef<Set<number> | null>(null);
  const { user, logout } = useAuthStore();
  const router = useRouter();

  // ── Mahsulot -> kategoriya nomi xaritasi (backend /products dan yuklanadi) ──
  const [productCategoryMap, setProductCategoryMap] = useState<Map<number, string>>(new Map());

  // ── Bugun tayyorlagan taomlar statistikasi (taom nomi -> dona soni) ──
  const [dailyStats, setDailyStats] = useState<Record<string, number>>({});
  const [statsOpen, setStatsOpen] = useState(false);
  const statsStorageKey = `cookDailyStats:${user?.id || "guest"}:${todayKey()}`;

  // Sahifa ochilganda bugungi statistikani localStorage'dan yuklash
  useEffect(() => {
    if (!user) return;
    try {
      const raw = localStorage.getItem(statsStorageKey);
      setDailyStats(raw ? JSON.parse(raw) : {});
    } catch {
      setDailyStats({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  function addToDailyStats(items: OrderItem[]) {
    setDailyStats((prev) => {
      const next = { ...prev };
      items.forEach((item) => {
        const name = item.product?.name || "Noma'lum";
        next[name] = (next[name] || 0) + item.quantity;
      });
      try { localStorage.setItem(statsStorageKey, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }

  const statsEntries = Object.entries(dailyStats).sort((a, b) => b[1] - a[1]);
  const totalDishesToday = statsEntries.reduce((s, [, qty]) => s + qty, 0);

  // Faqat taomi bor buyurtmalar oshxonaga chiqadi (faqat ichimlik bo'lsa oshpazga tegishli emas)
  const kitchenOrders = orders
    .map((order) => ({ order, foodItems: getFoodItems(order, productCategoryMap) }))
    .filter((o) => o.foodItems.length > 0);

  useEffect(() => {
    loadOrders();
    loadProductCategories();
    const interval = setInterval(loadOrders, 5000);
    return () => clearInterval(interval);
  }, []);

  async function loadOrders() {
    try {
      const data = await api.get<Order[]>("/orders?status=NEW,PREPARING");
      const currentIds = new Set(data.map((o) => o.id));
      if (lastOrderIdsRef.current === null) {
        lastOrderIdsRef.current = currentIds;
      } else {
        const hasNew = [...currentIds].some((id) => !lastOrderIdsRef.current!.has(id));
        if (hasNew) toast("Yangi buyurtma keldi!", { icon: "🔔", duration: 3000, position: "bottom-center" });
        lastOrderIdsRef.current = currentIds;
      }
      setOrders(data);
    } catch { /* silent */ }
  }

  // Mahsulotlar ro'yxatini yuklab, productId -> categoryName xaritasini tuzish
  async function loadProductCategories() {
    try {
      const products = await api.get<{ id: number; name: string; category?: { id: number; name: string } }[]>("/products");
      const map = new Map<number, string>();
      products.forEach((p) => {
        if (p.category?.name) map.set(p.id, p.category.name);
      });
      setProductCategoryMap(map);
    } catch { /* silent */ }
  }

  // "Tayyorlanmoqda" tugmasi uchun — to'g'ridan-to'g'ri o'zgartir
  async function startPreparing(order: Order) {
    try {
      await api.patch(`/orders/${order.id}`, { status: "PREPARING" });
      toast.success("Tayyorlanmoqda ▶", { position: "bottom-center" });
      loadOrders();
    } catch {
      toast.error("Xatolik", { position: "bottom-center" });
    }
  }

  // "Tayyor" bosganda — avval belgilash modali (faqat taomlar, ichimliklar avtomatik hisoblanadi)
  function openReadyModal(order: Order) {
    const allIds = new Set(getFoodItems(order, productCategoryMap).map((i) => i.id));
    setReadyModal({ order, prepared: allIds });
  }

  function toggleItem(itemId: number) {
    if (!readyModal) return;
    const next = new Set(readyModal.prepared);
    if (next.has(itemId)) next.delete(itemId);
    else next.add(itemId);
    setReadyModal({ ...readyModal, prepared: next });
  }

  async function confirmReady() {
    if (!readyModal) return;
    const { order, prepared } = readyModal;
    const foodItems = getFoodItems(order, productCategoryMap);
    const preparedItems = foodItems.filter((i) => prepared.has(i.id));
    const skippedItems = foodItems.filter((i) => !prepared.has(i.id));
    const skipItemIds = skippedItems.map((i) => i.id);
    try {
      // Pishirilmaganlarni bazadan o'chir va summani kamaytir
      await api.patch(`/orders/${order.id}`, { status: "READY", skipItemIds });
      addToDailyStats(preparedItems);
      setReadyModal(null);
      setReceipt({ order, cookName: user?.name || "Oshpaz", readyAt: new Date(), preparedItems, skippedItems });
      loadOrders();
    } catch {
      toast.error("Xatolik", { position: "bottom-center" });
    }
  }

  function handleLogout() { logout(); router.push("/login"); }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 px-3 sm:px-6 py-3 sm:py-4 flex items-center justify-between shadow-lg gap-2 flex-wrap">
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-2xl sm:text-3xl">👨‍🍳</span>
          <div>
            <h1 className="text-base sm:text-xl font-bold">Oshxona Paneli</h1>
            <p className="text-gray-400 text-xs sm:text-sm">{user?.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          {/* Bugungi statistikam */}
          <button
            onClick={() => setStatsOpen(true)}
            className="flex items-center gap-2 bg-emerald-600/20 border border-emerald-600/40 hover:bg-emerald-600/30 px-3 py-1.5 rounded-full transition"
          >
            <span className="text-sm">📊</span>
            <span className="text-sm font-semibold text-emerald-400">
              Bugun: {totalDishesToday} dona
            </span>
          </button>
          <div className="flex items-center gap-2 bg-gray-700 px-3 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs sm:text-sm">Jonli · {kitchenOrders.length} buyurtma</span>
          </div>
          <button onClick={handleLogout}
            className="px-3 sm:px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-medium rounded-lg transition">
            🚪 Chiqish
          </button>
        </div>
      </div>

      {/* Buyurtmalar */}
      <div className="p-3 sm:p-6">
        {kitchenOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-96 text-gray-500">
            <p className="text-6xl mb-4">✅</p>
            <p className="text-2xl font-bold">Barcha buyurtmalar bajarildi!</p>
            <p className="mt-2 text-gray-600">Yangi buyurtma kutilmoqda...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {kitchenOrders.map(({ order, foodItems }) => {
              const elapsed = Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 1000 / 60);
              const isUrgent = elapsed > 15;
              const groupedItems = groupByCategory(foodItems, productCategoryMap);

              return (
                <div key={order.id}
                  className={`rounded-2xl p-4 shadow-lg border ${
                    order.status === "NEW"
                      ? isUrgent ? "bg-red-900 border-red-500" : "bg-gray-800 border-blue-500"
                      : "bg-gray-800 border-yellow-500"
                  }`}>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-bold text-lg">#{order.id}</p>
                      {order.orderType === "TAKEAWAY" ? (
                        <span className="inline-flex items-center gap-1 bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                          🛍️ Olib ketish
                        </span>
                      ) : (
                        <p className="text-gray-400 text-sm">{order.table?.number}-stol</p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className={`text-xs text-white px-2 py-1 rounded-full ${STATUS_COLORS[order.status]}`}>
                        {STATUS_LABELS[order.status]}
                      </span>
                      <p className={`text-sm mt-1 ${isUrgent ? "text-red-400 font-bold" : "text-gray-400"}`}>
                        ⏱ {formatTime(order.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-xs text-gray-500 mb-2">Ofitsiant: {order.waiter?.name}</p>
                    {order.note && (
                      <div className="bg-yellow-500/20 border border-yellow-500/40 rounded-lg px-3 py-2 mb-2 flex items-start gap-2">
                        <span className="text-yellow-400 text-sm">📝</span>
                        <p className="text-yellow-200 text-xs font-medium">{order.note}</p>
                      </div>
                    )}
                    <div className="space-y-3">
                      {groupedItems.map(([catName, items]) => (
                        <div key={catName}>
                          <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1.5">{catName}</p>
                          <ul className="space-y-2">
                            {items.map((item) => (
                              <li key={item.id} className="bg-gray-700/50 rounded-lg px-3 py-2 flex items-center justify-between">
                                <span className="text-gray-100 font-medium text-sm">{item.product?.name}</span>
                                <span className="bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                                  × {item.quantity}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between items-center mt-3 pt-2 border-t border-gray-700">
                      <span className="text-gray-400 text-xs">Jami:</span>
                      <span className="text-green-400 font-bold text-sm">
                        {order.totalAmount.toLocaleString("uz-UZ")} so'm
                      </span>
                    </div>
                  </div>

                  {order.status === "NEW" && (
                    <button onClick={() => startPreparing(order)}
                      className="w-full py-2.5 rounded-xl font-semibold text-sm bg-yellow-500 hover:bg-yellow-400 text-gray-900 transition">
                      ▶ Tayyorlanmoqda
                    </button>
                  )}
                  {order.status === "PREPARING" && (
                    <button onClick={() => openReadyModal(order)}
                      className="w-full py-2.5 rounded-xl font-semibold text-sm bg-green-500 hover:bg-green-400 text-white transition">
                      ✅ Tayyor — belgilash
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Bugungi statistika modali ── */}
      {statsOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm max-h-[85vh] flex flex-col border border-gray-700">
            <div className="px-6 py-4 border-b border-gray-700 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">📊 Bugungi natijam</h2>
                <p className="text-gray-400 text-sm mt-0.5">Jami {totalDishesToday} dona taom tayyorlandi</p>
              </div>
              <button onClick={() => setStatsOpen(false)} className="text-gray-400 hover:text-white text-xl leading-none px-1">✕</button>
            </div>

            <div className="flex-1 overflow-auto p-4 space-y-2">
              {statsEntries.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                  <p className="text-4xl mb-2">🍽️</p>
                  <p className="text-sm">Bugun hali taom tayyorlanmagan</p>
                </div>
              ) : (
                statsEntries.map(([name, qty]) => (
                  <div key={name} className="flex items-center justify-between bg-gray-700/50 rounded-xl px-4 py-3">
                    <span className="text-gray-100 font-medium text-sm">{name}</span>
                    <span className="bg-emerald-500/20 text-emerald-400 text-sm font-bold px-2.5 py-1 rounded-lg">
                      {qty} ta
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-gray-700">
              <button onClick={() => setStatsOpen(false)}
                className="w-full py-2.5 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-xl text-sm font-semibold transition">
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Taomlarni belgilash modali ── */}
      {readyModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm max-h-[90vh] flex flex-col border border-gray-700">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-700">
              <h2 className="text-lg font-bold text-white">Tayyor bo'lgan taomlarni belgilang</h2>
              <p className="text-gray-400 text-sm mt-0.5">
                Buyurtma #{readyModal.order.id} · {tableLabel(readyModal.order)}
              </p>
            </div>

            {/* Taomlar ro'yxati — kategoriya bo'yicha guruhlangan */}
            <div className="flex-1 overflow-auto p-4 space-y-4">
              {groupByCategory(getFoodItems(readyModal.order, productCategoryMap), productCategoryMap).map(([catName, items]) => (
                <div key={catName}>
                  <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-2">{catName}</p>
                  <div className="space-y-2">
                    {items.map((item) => {
                      const isChecked = readyModal.prepared.has(item.id);
                      return (
                        <button
                          key={item.id}
                          onClick={() => toggleItem(item.id)}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition text-left ${
                            isChecked
                              ? "bg-green-900/40 border-green-500"
                              : "bg-gray-700/30 border-gray-600 opacity-60"
                          }`}
                        >
                          {/* Checkbox */}
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                            isChecked ? "bg-green-500 border-green-500" : "border-gray-500"
                          }`}>
                            {isChecked && <span className="text-white text-xs font-bold">✓</span>}
                          </div>
                          <div className="flex-1">
                            <p className={`font-semibold text-sm ${isChecked ? "text-white" : "text-gray-400"}`}>
                              {item.product?.name}
                            </p>
                            <p className={`text-xs mt-0.5 ${isChecked ? "text-green-400" : "text-gray-500"}`}>
                              {item.quantity} dona
                              {isChecked ? " · ✅ Tayyor" : " · ❌ Pishirilmadi"}
                            </p>
                          </div>
                          <span className={`text-lg font-bold px-2 py-0.5 rounded-lg ${
                            isChecked ? "bg-green-500/20 text-green-400" : "bg-gray-600/20 text-gray-500"
                          }`}>
                            ×{item.quantity}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Qisqacha hisobot */}
            <div className="px-4 pb-2">
              <div className="bg-gray-700/50 rounded-xl px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="text-green-400 font-semibold">
                  ✅ Tayyor: {readyModal.prepared.size} taom
                </span>
                <span className="text-red-400 font-semibold">
                  ❌ Yo'q: {getFoodItems(readyModal.order, productCategoryMap).length - readyModal.prepared.size} taom
                </span>
              </div>
            </div>

            {/* Tugmalar */}
            <div className="p-4 pt-2 flex gap-3 border-t border-gray-700">
              <button onClick={() => setReadyModal(null)}
                className="flex-1 py-3 border border-gray-600 text-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-700 transition">
                Bekor
              </button>
              <button
                onClick={confirmReady}
                disabled={readyModal.prepared.size === 0}
                className="flex-2 flex-grow-[2] py-3 bg-green-500 hover:bg-green-400 text-white rounded-xl text-sm font-bold transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ✅ Tasdiqla va chek chiqar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Oshpaz cheki ── */}
      {receipt && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white text-gray-900 rounded-2xl shadow-2xl w-full max-w-xs max-h-[90vh] overflow-auto">
            {/* Chek header */}
            <div className="bg-green-500 text-white px-6 pt-5 pb-4 text-center">
              <div className="text-4xl mb-1">👨‍🍳</div>
              <h2 className="text-lg font-bold">OSHPAZ HISOBOTI</h2>
              <p className="text-green-100 text-sm">{receipt.readyAt.toLocaleString("uz-UZ", { hour: "2-digit", minute: "2-digit", second: "2-digit", day: "2-digit", month: "2-digit" })}</p>
            </div>

            <div className="px-5 py-4">
              {/* Meta */}
              <div className="text-xs text-gray-500 space-y-1 border-b border-dashed border-gray-200 pb-3 mb-3">
                <div className="flex justify-between">
                  <span>Buyurtma:</span>
                  <span className="font-bold text-gray-800">#{receipt.order.id}</span>
                </div>
                <div className="flex justify-between">
                  <span>Joy:</span>
                  <span className="font-medium text-gray-700">{tableLabel(receipt.order)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Ofitsiant:</span>
                  <span className="font-medium text-gray-700">{receipt.order.waiter?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Oshpaz:</span>
                  <span className="font-medium text-green-700">{receipt.cookName}</span>
                </div>
              </div>

              {/* Pishirilgan taomlar */}
              {receipt.preparedItems.length > 0 && (
                <div className="mb-3">
                  <p className="text-xs font-bold text-green-700 uppercase mb-2 flex items-center gap-1">
                    <span>✅</span> Tayyorlangan ({receipt.preparedItems.length} taom)
                  </p>
                  <ul className="space-y-1.5">
                    {receipt.preparedItems.map((item) => (
                      <li key={item.id} className="flex items-center justify-between bg-green-50 rounded-lg px-3 py-2">
                        <span className="text-sm text-gray-800 font-medium">{item.product?.name}</span>
                        <span className="text-sm font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-lg">
                          × {item.quantity} dona
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Pishirilmagan taomlar */}
              {receipt.skippedItems.length > 0 && (
                <div className="mb-3">
                  <p className="text-xs font-bold text-red-600 uppercase mb-2 flex items-center gap-1">
                    <span>❌</span> Pishirilmadi ({receipt.skippedItems.length} taom)
                  </p>
                  <ul className="space-y-1.5">
                    {receipt.skippedItems.map((item) => (
                      <li key={item.id} className="flex items-center justify-between bg-red-50 rounded-lg px-3 py-2 opacity-70">
                        <span className="text-sm text-gray-500 line-through">{item.product?.name}</span>
                        <span className="text-sm font-bold text-red-400 bg-red-100 px-2 py-0.5 rounded-lg">
                          × {item.quantity} dona
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Jami */}
              <div className="border-t border-dashed border-gray-200 pt-3 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Tayyorlangan:</span>
                  <span className="font-bold text-green-700">
                    {receipt.preparedItems.reduce((s, i) => s + i.quantity, 0)} dona
                  </span>
                </div>
                {receipt.skippedItems.length > 0 && (
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-gray-400">Pishirilmadi:</span>
                    <span className="font-bold text-red-500">
                      {receipt.skippedItems.reduce((s, i) => s + i.quantity, 0)} dona
                    </span>
                  </div>
                )}
              </div>

              {/* Xabar */}
              <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-center mb-4">
                <p className="text-green-700 font-semibold text-sm">✅ Ofitsiantga xabar yuborildi</p>
              </div>

              {/* Tugmalar */}
              <div className="flex gap-2">
                <button onClick={() => window.print()}
                  className="flex-1 py-2.5 border-2 border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">
                  🖨️ Chop etish
                </button>
                <button onClick={() => setReceipt(null)}
                  className="flex-1 py-2.5 bg-green-500 text-white rounded-xl text-sm font-semibold hover:bg-green-600 transition">
                  Yopish
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
