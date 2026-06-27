"use client";
import DashboardLayout from "@/components/DashboardLayout";

const navItems = [
  { href: "/waiter", label: "Stollar", icon: "🪑" },
  { href: "/waiter/orders", label: "Mening buyurtmalarim", icon: "📋" },
];

export default function WaiterLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardLayout title="Ofitsiant Panel" navItems={navItems}>
      {children}
    </DashboardLayout>
  );
}
