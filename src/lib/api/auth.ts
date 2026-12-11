import { ApiError, apiGet, apiPatch, apiPost } from "./client";

/** Matches accountsMeModelSerializer on the Django backend (backend/accounts/serializers.py). */
export type Me = {
  id: number;
  username: string;
  email: string;
  phone: string | null;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  gender: string;
  marketing_opt_in: boolean;
  comm_preferences: Record<string, boolean>;
  is_staff: boolean;
  roles: string[];
  has_password: boolean;
};

export const fetchMe = () => apiGet<Me>("/api/v1/me").catch(() => null);

export type MeUpdateInput = Partial<
  Pick<Me, "first_name" | "last_name" | "email" | "phone" | "date_of_birth" | "gender" | "marketing_opt_in">
>;
export const updateMe = (payload: MeUpdateInput) => apiPatch<Me>("/api/v1/me", payload);

// Login entry point: tells the caller whether this email has an account
// (go to password/OTP login) or not (go to signup).
export type EmailLoginRequestResult = { status: "otp_sent" } | { status: "not_found" };

export async function requestEmailLogin(email: string): Promise<EmailLoginRequestResult> {
  try {
    await apiPost("/api/v1/auth/verify-email", { email });
    return { status: "otp_sent" };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return { status: "not_found" };
    throw e;
  }
}

export const loginWithPassword = (email: string, password: string) =>
  apiPost<Me>("/api/v1/auth/email-password-login", { email, password });

export const sendEmailOtp = (email: string) => apiPost<{ detail: string }>("/api/v1/auth/send-email-otp", { email });

export const verifyEmailOtp = (email: string, code: string) =>
  apiPost<Me>("/api/v1/auth/verify-email-otp", { email, code });

export type RegisterPayload = {
  email: string;
  password: string;
  date_of_birth: string;
  first_name?: string;
  last_name?: string;
};
export const registerAccount = (payload: RegisterPayload) => apiPost<Me>("/api/v1/auth/register", payload);

export const setPassword = (new_password: string) => apiPost<Me>("/api/v1/auth/password/set", { new_password });

export const forgotPassword = (email: string) =>
  apiPost<{ detail: string }>("/api/v1/auth/password/forgot", { email });

export const resetPassword = (email: string, code: string, new_password: string) =>
  apiPost<{ detail: string }>("/api/v1/auth/password/reset", { email, code, new_password });

export const logout = () => apiPost<{ detail: string }>("/api/v1/auth/logout");

export { ApiError };
