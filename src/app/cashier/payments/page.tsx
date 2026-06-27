"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Payment } from "@/types";
import toast from "react-hot-toast";

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "Naqd 💵",
  CARD: "Karta 💳",
  CLICK: "Click 📱",
  PAYME: "Payme 📲",
};

function formatPrice(n: number) {
  return n.toLocaleString("uz-UZ") + " so'm";
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

  useEffect(() => {
    api.get<Payment[]>(`/payments?date=${date}`)
      .then(setPayments)
      .catch(() => toast.error("To'lovlar yuklanmadi"));
  }, [date]);

  const total = payments.reduce((s, p) => s + p.amount, 0);
  const byType = payments.reduce((acc, p) => {
    acc[p.paymentType] = (acc[p.paymentType] || 0) + p.amount;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">To'lovlar tarixi</h1>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm text-center col-span-2 lg:col-span-1 border-l-4 border-green-500">
          <p className="text-gray-500 text-sm">Jami daromad</p>
          <p className="text-xl font-bold text-green-600">{formatPrice(total)}</p>
        </div>
        {Object.entries(byType).map(([type, amount]) => (
          <div key={type} className="bg-white rounded-xl p-4 shadow-sm text-center">
            <p className="text-gray-500 text-sm">{PAYMENT_LABELS[type] || type}</p>
            <p className="text-lg font-bold text-gray-800">{formatPrice(amount)}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              {["#", "Stol", "Ofitsiant", "Summa", "To'lov turi", "Vaqt"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payments.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-400 text-sm">#{p.id}</td>
                <td className="px-4 py-3 font-medium">{p.order?.table?.number}-stol</td>
                <td className="px-4 py-3 text-sm text-gray-600">{p.order?.waiter?.name}</td>
                <td className="px-4 py-3 font-semibold text-green-600">{formatPrice(p.amount)}</td>
                <td className="px-4 py-3 text-sm">{PAYMENT_LABELS[p.paymentType]}</td>
                <td className="px-4 py-3 text-xs text-gray-400">
                  {new Date(p.createdAt).toLocaleTimeString("uz-UZ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {payments.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="text-4xl mb-2">💰</p>
            <p>Bu kun to'lov yo'q</p>
          </div>
        )}
      </div>
    </div>
  );
}
