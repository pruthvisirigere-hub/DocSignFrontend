"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";
import { AuthFlow } from "@/components/auth/AuthFlow";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, refresh } = useAuth();

  useEffect(() => {
    if (!loading && user) router.replace("/documents");
  }, [loading, user, router]);

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-ink">Sign in</h1>
      <p className="mb-6 text-sm text-muted">Sign in with your email, or create a new account.</p>
      <AuthFlow onSuccess={() => router.replace("/documents")} onRefreshAuth={refresh} />
    </div>
  );
}
