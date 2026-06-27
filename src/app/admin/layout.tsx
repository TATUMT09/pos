"use client";
import DashboardLayout from "@/components/DashboardLayout";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: "📊", exact: true },
  { href: "/admin/users", label: "Xodimlar", icon: "👥" },
  { href: "/admin/tables", label: "Stollar", icon: "🪑" },
  { href: "/admin/menu", label: "Menyu", icon: "📋" },
  { href: "/admin/statistics", label: "Statistika", icon: "📈" },
  { href: "/admin/orders", label: "Buyurtmalar", icon: "📝" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardLayout title="Admin Panel" navItems={navItems}>
      {children}
    </DashboardLayout>
  );
}
