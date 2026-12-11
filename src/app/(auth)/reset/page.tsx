"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";
import { AuthFlow } from "@/components/auth/AuthFlow";

export default function ResetPage() {
  const router = useRouter();
  const { user, loading, refresh } = useAuth();

  useEffect(() => {
    if (!loading && user) router.replace("/documents");
  }, [loading, user, router]);

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-ink">Reset your password</h1>
      <p className="mb-6 text-sm text-muted">We&apos;ll email you a code to confirm it&apos;s you.</p>
      <AuthFlow initialStep="forgot" onSuccess={() => router.replace("/documents")} onRefreshAuth={refresh} />
    </div>
  );
}
