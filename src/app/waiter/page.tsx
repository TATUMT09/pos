"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Table, Order } from "@/types";
import toast from "react-hot-toast";

export default function WaiterTablesPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [orderCounts, setOrderCounts] = useState<Record<number, number>>({});
  const router = useRouter();

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, []);

  async function loadData() {
    try {
      const [tbls, orders] = await Promise.all([
        api.get<Table[]>("/tables"),
        api.get<Order[]>("/orders?status=NEW,PREPARING,READY,DELIVERED"),
      ]);
      setTables(tbls);

      // Har stol uchun faol zakas soni
      const counts: Record<number, number> = {};
      orders.forEach((o) => {
        if (o.tableId) counts[o.tableId] = (counts[o.tableId] || 0) + 1;
      });
      setOrderCounts(counts);
    } catch {
      toast.error("Stollar yuklanmadi");
    }
  }

  const free = tables.filter((t) => t.status === "FREE").length;
  const busy = tables.filter((t) => t.status === "BUSY").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Stollar</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            <span className="text-green-600 font-medium">{free} bo'sh</span>
            {" · "}
            <span className="text-red-500 font-medium">{busy} band</span>
          </p>
        </div>
        <div className="flex gap-3 items-center text-sm text-gray-500">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-green-400 inline-block" /> Bo'sh
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-orange-400 inline-block" /> Band — zakas olsa bo'ladi
          </span>
        </div>
      </div>

      {/* Olib ketish kartasi */}
      <div
        onClick={() => router.push("/waiter/order/takeaway")}
        className="cursor-pointer bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl p-5 flex items-center gap-4 shadow-lg shadow-amber-200 hover:shadow-xl hover:scale-[1.01] transition-all duration-200"
      >
        <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center text-3xl flex-shrink-0">
          🛍️
        </div>
        <div className="text-white">
          <p className="text-xl font-bold">Olib ketish</p>
          <p className="text-amber-100 text-sm mt-0.5">Stolsiz buyurtma — mijoz o'zi olib ketadi</p>
        </div>
        <div className="ml-auto text-white/70 text-2xl">→</div>
      </div>

      {/* Stollar grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {tables.map((t) => {
          const count = orderCounts[t.id] || 0;
          const isBusy = t.status === "BUSY";

          return (
            <button
              key={t.id}
              onClick={() => router.push(`/waiter/order/${t.id}`)}
              className={`relative p-5 rounded-2xl shadow-sm border-2 transition hover:scale-105 text-center group ${
                isBusy
                  ? "bg-orange-50 border-orange-300 hover:border-orange-500 hover:bg-orange-100"
                  : "bg-white border-green-200 hover:border-green-400"
              }`}
            >
              <div className="text-4xl mb-2">🪑</div>
              <p className="text-xl font-bold text-gray-800">{t.number}-stol</p>

              {isBusy ? (
                <div className="mt-1 space-y-0.5">
                  <p className="text-xs font-semibold text-orange-600">
                    {count > 0 ? `${count} ta faol zakas` : "Band"}
                  </p>
                  <p className="text-[10px] text-orange-400 font-medium">+ yangi zakas olsa bo'ladi</p>
                </div>
              ) : (
                <p className="text-sm font-medium text-green-600 mt-1">Bo'sh</p>
              )}

              {/* Zakas soni badge */}
              {count > 0 && (
                <span className="absolute -top-2 -right-2 w-6 h-6 bg-orange-500 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-md">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tables.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-5xl mb-3">🪑</p>
          <p className="text-lg">Stollar yo'q</p>
          <p className="text-sm mt-1">Admin stol qo'shishi kerak</p>
        </div>
      )}
    </div>
  );
}
