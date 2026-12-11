"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff, Lock, type LucideIcon } from "lucide-react";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon?: LucideIcon;
  error?: string;
  hint?: string;
};

const BASE =
  "w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-shadow duration-150 placeholder:text-muted-light disabled:cursor-not-allowed disabled:bg-surface-sunken";
const FOCUS_RING = "focus:border-primary focus:shadow-[0_0_0_3px_var(--ring)]";
const ERROR_RING = "border-danger focus:border-danger focus:shadow-[0_0_0_3px_rgba(217,45,32,0.12)]";

export function Field({ label, icon: Icon, error, hint, className = "", readOnly, id, ...props }: FieldProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, "-");
  return (
    <label htmlFor={inputId} className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-ink-soft">{label}</span>
      <div className="relative flex items-center">
        {Icon && <Icon size={16} strokeWidth={1.75} className="pointer-events-none absolute left-3 text-muted-light" />}
        <input
          id={inputId}
          readOnly={readOnly}
          className={`${BASE} ${Icon ? "pl-9" : ""} ${
            readOnly ? "border-border bg-surface-sunken text-muted" : error ? ERROR_RING : `border-border ${FOCUS_RING}`
          } ${className}`}
          {...props}
        />
      </div>
      {error ? <span className="text-xs text-danger">{error}</span> : hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function PasswordField({ label, error, className = "", id, ...props }: Omit<FieldProps, "type" | "icon">) {
  const [visible, setVisible] = useState(false);
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, "-");
  return (
    <label htmlFor={inputId} className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-ink-soft">{label}</span>
      <div className="relative flex items-center">
        <Lock size={16} strokeWidth={1.75} className="pointer-events-none absolute left-3 text-muted-light" />
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          className={`${BASE} pl-9 pr-10 ${error ? ERROR_RING : `border-border ${FOCUS_RING}`} ${className}`}
          {...props}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-3 cursor-pointer text-muted-light transition-colors hover:text-ink-soft"
        >
          {visible ? <EyeOff size={16} strokeWidth={1.75} /> : <Eye size={16} strokeWidth={1.75} />}
        </button>
      </div>
      {error && <span className="text-xs text-danger">{error}</span>}
    </label>
  );
}
