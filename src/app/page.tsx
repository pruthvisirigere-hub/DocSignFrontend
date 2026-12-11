"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Spinner } from "@/components/ui/Spinner";

export default function Home() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    router.replace(user ? "/documents" : "/login");
  }, [loading, user, router]);

  return (
    <div className="flex flex-1 items-center justify-center">
      <Spinner size={22} className="text-muted" />
    </div>
  );
}
