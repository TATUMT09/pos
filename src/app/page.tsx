"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

export default function HomePage() {
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!user) {
      router.replace("/login");
      return;
    }
    switch (user.role) {
      case "ADMIN": router.replace("/admin"); break;
      case "WAITER": router.replace("/waiter"); break;
      case "CASHIER": router.replace("/cashier"); break;
      case "COOK": router.replace("/kitchen"); break;
      default: router.replace("/login");
    }
  }, [user, router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
    </div>
  );
}
