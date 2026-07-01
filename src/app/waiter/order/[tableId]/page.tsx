"use client";
import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Product, Category, CartItem, Order } from "@/types";
import toast from "react-hot-toast";

function fmt(n: number) { return n.toLocaleString("uz-UZ") + " so'm"; }

const STATUS_LABELS: Record<string, string> = {
  NEW: "Yangi", PREPARING: "Tayyorlanmoqda", READY: "Tayyor ✅", DELIVERED: "Yetkazildi",
};
const STATUS_COLORS: Record<string, string> = {
  NEW: "bg-blue-100 text-blue-700",
  PREPARING: "bg-yellow-100 text-yellow-700",
  READY: "bg-green-100 text-green-700",
  DELIVERED: "bg-purple-100 text-purple-700",
};

export default function OrderPage({ params }: { params: Promise<{ tableId: string }> }) {
  const { tableId } = use(params);
  const isTakeaway = tableId === "takeaway";
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [note, setNote] = useState("");
  const [filterCat, setFilterCat] = useState<number | "all">("all");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"menu" | "active">("menu");
  const [addToOrder, setAddToOrder] = useState<Order | null>(null);
  const [addCart, setAddCart] = useState<CartItem[]>([]);
  const [addFilterCat, setAddFilterCat] = useState<number | "all">("all");
  const [addLoading, setAddLoading] = useState(false);

  // Mobil uchun: savat pastdan chiqadigan panel (drawer) holati
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [mobileAddCartOpen, setMobileAddCartOpen] = useState(false);

  useEffect(() => { loadData(); }, [tableId]);

  async function loadData() {
    const query = isTakeaway
      ? "/orders?orderType=TAKEAWAY&status=NEW,PREPARING,READY,DELIVERED"
      : `/orders?tableId=${tableId}&status=NEW,PREPARING,READY,DELIVERED`;
    const [prods, cats, orders] = await Promise.all([
      api.get<Product[]>("/products"),
      api.get<Category[]>("/categories"),
      api.get<Order[]>(query),
    ]);
    setProducts(prods);
    setCategories(cats);
    setActiveOrders(orders);
  }

  function addToCart(p: Product) {
    setCart((prev) => {
      const ex = prev.find((c) => c.product.id === p.id);
      if (ex) return prev.map((c) => c.product.id === p.id ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { product: p, quantity: 1 }];
    });
  }
  function removeFromCart(productId: number) {
    setCart((prev) => {
      const item = prev.find((c) => c.product.id === productId);
      if (!item) return prev;
      if (item.quantity === 1) return prev.filter((c) => c.product.id !== productId);
      return prev.map((c) => c.product.id === productId ? { ...c, quantity: c.quantity - 1 } : c);
    });
  }

  function addToAddCart(p: Product) {
    setAddCart((prev) => {
      const ex = prev.find((c) => c.product.id === p.id);
      if (ex) return prev.map((c) => c.product.id === p.id ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { product: p, quantity: 1 }];
    });
  }
  function removeFromAddCart(productId: number) {
    setAddCart((prev) => {
      const item = prev.find((c) => c.product.id === productId);
      if (!item) return prev;
      if (item.quantity === 1) return prev.filter((c) => c.product.id !== productId);
      return prev.map((c) => c.product.id === productId ? { ...c, quantity: c.quantity - 1 } : c);
    });
  }

  const cartTotal = cart.reduce((s, c) => s + c.product.price * c.quantity, 0);
  const addCartTotal = addCart.reduce((s, c) => s + c.product.price * c.quantity, 0);
  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);
  const addCartCount = addCart.reduce((s, c) => s + c.quantity, 0);

  async function submitOrder() {
    if (cart.length === 0) { toast.error("Savat bo'sh"); return; }
    setLoading(true);
    try {
      const body = isTakeaway
        ? { orderType: "TAKEAWAY", note: note.trim() || null, items: cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })) }
        : { orderType: "DINE_IN", tableId: Number(tableId), note: note.trim() || null, items: cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })) };
      await api.post("/orders", body);
      toast.success(isTakeaway ? "Olib ketish buyurtmasi yuborildi! 🛍️" : "Buyurtma yuborildi!");
      setCart([]); setNote(""); setMobileCartOpen(false); loadData();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    } finally { setLoading(false); }
  }

  async function submitAddItems() {
    if (!addToOrder || addCart.length === 0) { toast.error("Taom tanlang"); return; }
    setAddLoading(true);
    try {
      await api.post(`/orders/${addToOrder.id}/items`, {
        items: addCart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
      });
      toast.success("Taomlar qo'shildi! Oshpazga qayta yuborildi 🍳");
      setAddToOrder(null); setAddCart([]); setMobileAddCartOpen(false); loadData();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    } finally { setAddLoading(false); }
  }

  const filtered = (filterCat === "all" ? products : products.filter((p) => p.categoryId === filterCat));
  const addFiltered = (addFilterCat === "all" ? products : products.filter((p) => p.categoryId === addFilterCat));

  return (
    <div className="h-[100dvh] flex flex-col">
      {/* Header */}
      <div className={`border-b px-3 sm:px-6 py-3 sm:py-4 flex items-center gap-2 sm:gap-4 ${isTakeaway ? "bg-gradient-to-r from-amber-50 to-orange-50" : "bg-white"}`}>
        <button onClick={() => router.push("/waiter")} className="text-gray-500 hover:text-gray-800 text-sm font-medium shrink-0">
          ← <span className="hidden sm:inline">Orqaga</span>
        </button>
        <div className="flex items-center gap-2 min-w-0">
          {isTakeaway ? (
            <><span className="text-xl sm:text-2xl">🛍️</span>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold text-gray-800 truncate">Olib ketish</h1>
                <p className="text-[10px] sm:text-xs text-amber-600 font-medium">Stolsiz buyurtma</p>
              </div></>
          ) : (
            <h1 className="text-base sm:text-xl font-bold text-gray-800 truncate">{tableId}-stol buyurtmasi</h1>
          )}
        </div>
        <div className="flex ml-auto gap-1.5 sm:gap-2 shrink-0">
          <button onClick={() => setTab("menu")}
            className={`px-2.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium ${tab === "menu" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"}`}>
            Menyu
          </button>
          <button onClick={() => setTab("active")}
            className={`px-2.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium relative ${tab === "active" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"}`}>
            <span className="hidden sm:inline">Faol buyurtmalar</span>
            <span className="sm:hidden">Faol</span>
            {activeOrders.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center">
                {activeOrders.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {tab === "menu" ? (
        <div className="flex flex-1 overflow-hidden relative">
          {/* Menyu */}
          <div className="flex-1 overflow-auto p-3 sm:p-4 pb-24 lg:pb-4">
            <div className="flex gap-2 mb-4 overflow-x-auto pb-2 -mx-3 px-3 sm:mx-0 sm:px-0">
              <button onClick={() => setFilterCat("all")}
                className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${filterCat === "all" ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-100"}`}>
                Hammasi
              </button>
              {categories.map((c) => (
                <button key={c.id} onClick={() => setFilterCat(c.id)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${filterCat === c.id ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-100"}`}>
                  {c.name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-2.5 sm:gap-3">
              {filtered.map((p) => {
                const cartItem = cart.find((c) => c.product.id === p.id);
                return (
                  <div key={p.id} onClick={() => addToCart(p)}
                    className="bg-white rounded-xl p-3 sm:p-4 shadow-sm border hover:border-blue-300 active:scale-95 transition cursor-pointer">
                    <div className="text-2xl sm:text-3xl mb-1.5 sm:mb-2 text-center">🍽️</div>
                    <p className="font-semibold text-gray-800 text-xs sm:text-sm leading-tight">{p.name}</p>
                    <p className="text-[10px] sm:text-xs text-gray-400 mt-0.5">{p.category?.name}</p>
                    <div className="flex items-center justify-between mt-1.5 sm:mt-2">
                      <p className="text-blue-600 font-bold text-xs sm:text-sm">{fmt(p.price)}</p>
                      {cartItem && (
                        <span className="bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                          {cartItem.quantity}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Savat — desktop/tablet: doim ko'rinadigan yon panel */}
          <div className="hidden lg:flex w-72 bg-white border-l flex-col">
            <CartPanel
              isTakeaway={isTakeaway}
              cart={cart}
              cartTotal={cartTotal}
              note={note}
              setNote={setNote}
              loading={loading}
              addToCart={addToCart}
              removeFromCart={removeFromCart}
              submitOrder={submitOrder}
              setCart={setCart}
            />
          </div>

          {/* Savat — mobil: pastda suzuvchi tugma */}
          {cart.length > 0 && (
            <button
              onClick={() => setMobileCartOpen(true)}
              className={`lg:hidden fixed bottom-4 left-3 right-3 z-30 flex items-center justify-between px-4 py-3.5 rounded-2xl text-white font-semibold shadow-lg ${
                isTakeaway ? "bg-gradient-to-r from-amber-500 to-orange-500" : "bg-blue-600"
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="bg-white/25 rounded-full w-6 h-6 flex items-center justify-center text-xs">{cartCount}</span>
                {isTakeaway ? "Olib ketish savati" : "Savatni ko'rish"}
              </span>
              <span>{fmt(cartTotal)}</span>
            </button>
          )}

          {/* Savat — mobil: pastdan chiqadigan panel */}
          {mobileCartOpen && (
            <div className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end">
              <div className="absolute inset-0 bg-black/50" onClick={() => setMobileCartOpen(false)} />
              <div className="relative bg-white rounded-t-2xl max-h-[85vh] flex flex-col">
                <div className="flex items-center justify-between px-4 py-3 border-b">
                  <h2 className="font-bold text-gray-800">{isTakeaway ? "🛍️ Olib ketish" : "🛒 Savat"}</h2>
                  <button onClick={() => setMobileCartOpen(false)} className="text-gray-400 text-xl leading-none px-2">✕</button>
                </div>
                <CartPanel
                  isTakeaway={isTakeaway}
                  cart={cart}
                  cartTotal={cartTotal}
                  note={note}
                  setNote={setNote}
                  loading={loading}
                  addToCart={addToCart}
                  removeFromCart={removeFromCart}
                  submitOrder={submitOrder}
                  setCart={setCart}
                  scrollable
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Faol buyurtmalar */
        <div className="flex-1 overflow-auto p-3 sm:p-6">
          {activeOrders.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
              <p className="text-4xl mb-2">{isTakeaway ? "🛍️" : "📋"}</p>
              <p>{isTakeaway ? "Faol olib ketish buyurtmasi yo'q" : "Bu stolda faol buyurtma yo'q"}</p>
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {activeOrders.map((order) => (
                <div key={order.id} className="bg-white rounded-xl shadow-sm p-3 sm:p-4">
                  <div className="flex items-center justify-between mb-3 flex-wrap gap-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-gray-800">Buyurtma #{order.id}</p>
                      {order.orderType === "TAKEAWAY" && (
                        <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-0.5 rounded-full">🛍️ Olib ketish</span>
                      )}
                      {order.note && (
                        <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-0.5 rounded-full">📝 {order.note}</span>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[order.status]}`}>
                      {STATUS_LABELS[order.status]}
                    </span>
                  </div>
                  <ul className="space-y-1 mb-3">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex justify-between text-sm text-gray-600">
                        <span>{item.product?.name} × {item.quantity}</span>
                        <span>{fmt(item.totalPrice)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="border-t pt-2 flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <span className="text-sm font-semibold text-gray-800">Jami: </span>
                      <span className="text-blue-600 font-bold">{fmt(order.totalAmount)}</span>
                    </div>
                    {order.status !== "PAID" && (
                      <button
                        onClick={() => { setAddToOrder(order); setAddCart([]); setAddFilterCat("all"); }}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-600 border border-green-200 rounded-lg text-sm font-semibold hover:bg-green-100 transition"
                      >
                        + Taom qo'shish
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Mavjud buyurtmaga taom qo'shish modali ── */}
      {addToOrder && (
        <div className="fixed inset-0 bg-black/60 flex flex-col lg:flex-row z-50">
          {/* Menyu */}
          <div className="flex-1 bg-gray-50 overflow-auto p-3 sm:p-4 pb-24 lg:pb-4">
            <div className="flex items-center gap-3 mb-4">
              <button onClick={() => { setAddToOrder(null); setAddCart([]); }}
                className="text-gray-500 hover:text-gray-800 text-sm font-medium shrink-0">← Bekor</button>
              <h2 className="text-base sm:text-lg font-bold text-gray-800 truncate">
                #{addToOrder.id} buyurtmaga taom qo'shish
              </h2>
            </div>
            <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
              <button onClick={() => setAddFilterCat("all")}
                className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${addFilterCat === "all" ? "bg-blue-600 text-white" : "bg-white text-gray-600"}`}>
                Hammasi
              </button>
              {categories.map((c) => (
                <button key={c.id} onClick={() => setAddFilterCat(c.id)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${addFilterCat === c.id ? "bg-blue-600 text-white" : "bg-white text-gray-600"}`}>
                  {c.name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {addFiltered.map((p) => {
                const cartItem = addCart.find((c) => c.product.id === p.id);
                return (
                  <div key={p.id} onClick={() => addToAddCart(p)}
                    className="bg-white rounded-xl p-3 sm:p-4 shadow-sm border hover:border-green-300 active:scale-95 transition cursor-pointer">
                    <div className="text-2xl sm:text-3xl mb-1.5 sm:mb-2 text-center">🍽️</div>
                    <p className="font-semibold text-gray-800 text-xs sm:text-sm leading-tight">{p.name}</p>
                    <p className="text-[10px] sm:text-xs text-gray-400 mt-0.5">{p.category?.name}</p>
                    <div className="flex items-center justify-between mt-1.5 sm:mt-2">
                      <p className="text-green-600 font-bold text-xs sm:text-sm">{fmt(p.price)}</p>
                      {cartItem && (
                        <span className="bg-green-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                          {cartItem.quantity}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mini savat — desktop/tablet: yon panel */}
          <div className="hidden lg:flex w-72 bg-white border-l flex-col">
            <AddCartPanel
              addToOrder={addToOrder}
              addCart={addCart}
              addCartTotal={addCartTotal}
              addLoading={addLoading}
              addToAddCart={addToAddCart}
              removeFromAddCart={removeFromAddCart}
              submitAddItems={submitAddItems}
            />
          </div>

          {/* Mini savat — mobil: pastda suzuvchi tugma */}
          {addCart.length > 0 && (
            <button
              onClick={() => setMobileAddCartOpen(true)}
              className="lg:hidden fixed bottom-4 left-3 right-3 z-[60] flex items-center justify-between px-4 py-3.5 rounded-2xl text-white font-semibold shadow-lg bg-green-600"
            >
              <span className="flex items-center gap-2">
                <span className="bg-white/25 rounded-full w-6 h-6 flex items-center justify-center text-xs">{addCartCount}</span>
                Qo'shimchalarni ko'rish
              </span>
              <span>+{fmt(addCartTotal)}</span>
            </button>
          )}

          {/* Mini savat — mobil: pastdan chiqadigan panel */}
          {mobileAddCartOpen && (
            <div className="lg:hidden fixed inset-0 z-[70] flex flex-col justify-end">
              <div className="absolute inset-0 bg-black/50" onClick={() => setMobileAddCartOpen(false)} />
              <div className="relative bg-white rounded-t-2xl max-h-[85vh] flex flex-col">
                <div className="flex items-center justify-between px-4 py-3 border-b">
                  <h2 className="font-bold text-gray-800">➕ Qo'shimcha taomlar</h2>
                  <button onClick={() => setMobileAddCartOpen(false)} className="text-gray-400 text-xl leading-none px-2">✕</button>
                </div>
                <AddCartPanel
                  addToOrder={addToOrder}
                  addCart={addCart}
                  addCartTotal={addCartTotal}
                  addLoading={addLoading}
                  addToAddCart={addToAddCart}
                  removeFromAddCart={removeFromAddCart}
                  submitAddItems={submitAddItems}
                  scrollable
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Asosiy savat paneli (desktop yon panel va mobil drawer uchun umumiy) ── */
function CartPanel({
  isTakeaway, cart, cartTotal, note, setNote, loading, addToCart, removeFromCart, submitOrder, setCart, scrollable,
}: {
  isTakeaway: boolean;
  cart: CartItem[];
  cartTotal: number;
  note: string;
  setNote: (v: string) => void;
  loading: boolean;
  addToCart: (p: Product) => void;
  removeFromCart: (id: number) => void;
  submitOrder: () => void;
  setCart: (v: CartItem[]) => void;
  scrollable?: boolean;
}) {
  return (
    <>
      {!scrollable && (
        <div className={`p-4 border-b flex items-center gap-2 ${isTakeaway ? "bg-amber-50" : ""}`}>
          <span>{isTakeaway ? "🛍️" : "🛒"}</span>
          <h2 className="font-bold text-gray-800">{isTakeaway ? "Olib ketish" : "Savat"}</h2>
        </div>
      )}
      <div className={`flex-1 overflow-auto p-4 space-y-2 ${scrollable ? "" : ""}`}>
        {cart.length === 0 ? (
          <p className="text-gray-400 text-sm text-center mt-8">Savat bo'sh</p>
        ) : (
          cart.map((item) => (
            <div key={item.product.id} className="flex items-center gap-2 bg-gray-50 rounded-lg p-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{item.product.name}</p>
                <p className="text-xs text-gray-500">{fmt(item.product.price)} × {item.quantity}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => removeFromCart(item.product.id)}
                  className="w-7 h-7 rounded-full bg-red-100 text-red-600 text-sm font-bold flex items-center justify-center hover:bg-red-200">-</button>
                <span className="w-5 text-center text-sm font-bold">{item.quantity}</span>
                <button onClick={() => addToCart(item.product)}
                  className="w-7 h-7 rounded-full bg-blue-100 text-blue-600 text-sm font-bold flex items-center justify-center hover:bg-blue-200">+</button>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="p-4 border-t">
        {isTakeaway && (
          <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-amber-50 rounded-lg">
            <span className="text-amber-500">🛍️</span>
            <span className="text-xs text-amber-700 font-medium">Olib ketish buyurtmasi</span>
          </div>
        )}
        <textarea
          placeholder="📝 Izoh: piyozsiz, qo'shimcha sos..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 text-gray-700 mb-3 placeholder-gray-400"
        />
        <div className="flex justify-between font-bold text-gray-800 mb-3">
          <span>Jami:</span>
          <span className="text-blue-600">{fmt(cartTotal)}</span>
        </div>
        <button onClick={submitOrder} disabled={loading || cart.length === 0}
          className={`w-full py-3 text-white rounded-xl font-semibold transition disabled:opacity-60 ${
            isTakeaway ? "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600" : "bg-blue-600 hover:bg-blue-700"
          }`}>
          {loading ? "Yuborilmoqda..." : isTakeaway ? "🛍️ Olib ketish" : "Buyurtma yuborish"}
        </button>
        {cart.length > 0 && (
          <button onClick={() => setCart([])} className="w-full py-2 mt-2 text-red-500 text-sm hover:underline">
            Savatni tozalash
          </button>
        )}
      </div>
    </>
  );
}

/* ── Qo'shimcha taom savati paneli (desktop yon panel va mobil drawer uchun umumiy) ── */
function AddCartPanel({
  addToOrder, addCart, addCartTotal, addLoading, addToAddCart, removeFromAddCart, submitAddItems, scrollable,
}: {
  addToOrder: Order;
  addCart: CartItem[];
  addCartTotal: number;
  addLoading: boolean;
  addToAddCart: (p: Product) => void;
  removeFromAddCart: (id: number) => void;
  submitAddItems: () => void;
  scrollable?: boolean;
}) {
  return (
    <>
      {!scrollable && (
        <div className="p-4 border-b bg-green-50">
          <p className="font-bold text-green-800 text-sm">➕ Qo'shimcha taomlar</p>
          <p className="text-xs text-green-600 mt-0.5">Buyurtma #{addToOrder.id}</p>
        </div>
      )}
      <div className="flex-1 overflow-auto p-4 space-y-2">
        {addCart.length === 0 ? (
          <p className="text-gray-400 text-sm text-center mt-8">Taom tanlanmagan</p>
        ) : (
          addCart.map((item) => (
            <div key={item.product.id} className="flex items-center gap-2 bg-gray-50 rounded-lg p-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{item.product.name}</p>
                <p className="text-xs text-gray-500">{fmt(item.product.price)} × {item.quantity}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => removeFromAddCart(item.product.id)}
                  className="w-7 h-7 rounded-full bg-red-100 text-red-600 text-sm font-bold flex items-center justify-center">-</button>
                <span className="w-5 text-center text-sm font-bold">{item.quantity}</span>
                <button onClick={() => addToAddCart(item.product)}
                  className="w-7 h-7 rounded-full bg-green-100 text-green-600 text-sm font-bold flex items-center justify-center">+</button>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="p-4 border-t">
        <div className="flex justify-between font-bold text-gray-800 mb-3">
          <span>Qo'shimcha:</span>
          <span className="text-green-600">+{fmt(addCartTotal)}</span>
        </div>
        <div className="flex justify-between text-sm text-gray-500 mb-3">
          <span>Yangi jami:</span>
          <span className="font-semibold">{fmt(addToOrder.totalAmount + addCartTotal)}</span>
        </div>
        <button onClick={submitAddItems} disabled={addLoading || addCart.length === 0}
          className="w-full py-3 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition disabled:opacity-60">
          {addLoading ? "Qo'shilmoqda..." : "✅ Qo'shish va yuborish"}
        </button>
      </div>
    </>
  );
}
