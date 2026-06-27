"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Order, OrderStatus } from "@/types";
import { useAuthStore } from "@/store/authStore";
import toast from "react-hot-toast";

const STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: "Yangi",
  PREPARING: "Tayyorlanmoqda",
  READY: "Tayyor",
  DELIVERED: "Yetkazildi",
  PAID: "To'langan",
};
const STATUS_COLORS: Record<OrderStatus, string> = {
  NEW: "bg-blue-100 text-blue-700",
  PREPARING: "bg-yellow-100 text-yellow-700",
  READY: "bg-green-100 text-green-700",
  DELIVERED: "bg-purple-100 text-purple-700",
  PAID: "bg-gray-100 text-gray-600",
};

function formatPrice(n: number) {
  return n.toLocaleString("uz-UZ") + " so'm";
}

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const { user } = useAuthStore();

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 8000);
    return () => clearInterval(interval);
  }, []);

  async function loadOrders() {
    try {
      const today = new Date().toISOString().split("T")[0];
      const data = await api.get<Order[]>(`/orders?date=${today}`);
      const mine = data.filter((o) => o.waiterId === user?.id);
      setOrders(mine);
    } catch {
      toast.error("Buyurtmalar yuklanmadi");
    }
  }

  async function markDelivered(orderId: number) {
    try {
      await api.patch(`/orders/${orderId}`, { status: "DELIVERED" });
      toast.success("Yetkazildi deb belgilandi");
      loadOrders();
    } catch {
      toast.error("Xatolik");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Mening buyurtmalarim (bugun)</h1>
      {orders.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-4xl mb-2">📋</p>
          <p>Bugun buyurtma yo'q</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {orders.map((o) => (
            <div key={o.id} className="bg-white rounded-xl shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-bold text-gray-800">Buyurtma #{o.id}</p>
                  <p className="text-sm text-gray-500">{o.table?.number}-stol · {new Date(o.createdAt).toLocaleTimeString("uz-UZ")}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[o.status]}`}>
                    {STATUS_LABELS[o.status]}
                  </span>
                  {o.status === "READY" && (
                    <button
                      onClick={() => markDelivered(o.id)}
                      className="px-3 py-1 bg-purple-600 text-white text-xs rounded-full hover:bg-purple-700"
                    >
                      Yetkazildi
                    </button>
                  )}
                </div>
              </div>
              <ul className="space-y-0.5 text-sm text-gray-600 mb-2">
                {o.items.map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <span>{item.product?.name} × {item.quantity}</span>
                    <span>{formatPrice(item.totalPrice)}</span>
                  </li>
                ))}
              </ul>
              <div className="border-t pt-2 flex justify-between font-semibold text-sm">
                <span>Jami:</span>
                <span className="text-blue-600">{formatPrice(o.totalAmount)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
