"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { fetchMe, logout as apiLogout, type Me } from "@/lib/api/auth";
import { onUnauthorized } from "@/lib/api/client";

type AuthContextValue = {
  user: Me | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const userRef = useRef<Me | null>(null);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  async function refresh() {
    setUser(await fetchMe());
  }

  useEffect(() => {
    // Bootstraps the session from the auth cookie on first load -- there's
    // no server-rendered alternative since the cookie is httpOnly.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh().finally(() => setLoading(false));
  }, []);

  // A 401 only means the session expired if we were actually signed in --
  // a guest's expected 401 must not redirect.
  useEffect(() => {
    return onUnauthorized(() => {
      if (!userRef.current) return;
      setUser(null);
      router.replace("/login");
    });
  }, [router]);

  async function logout() {
    await apiLogout();
    setUser(null);
    router.replace("/login");
  }

  return (
    <AuthContext.Provider value={{ user, loading, refresh, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
