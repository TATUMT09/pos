"use client";
import DashboardLayout from "@/components/DashboardLayout";

const navItems = [
  { href: "/cashier", label: "Stollar va hisob", icon: "💰" },
  { href: "/cashier/payments", label: "To'lovlar tarixi", icon: "📜" },
];

export default function CashierLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardLayout title="Kassir Panel" navItems={navItems}>
      {children}
    </DashboardLayout>
  );
}
