import type { ReactNode } from "react";
import { FileText } from "lucide-react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(900px circle at 10% 10%, rgba(99,91,255,0.35), transparent 60%), radial-gradient(700px circle at 90% 85%, rgba(67,56,202,0.35), transparent 55%)",
          }}
        />
        <div className="relative flex items-center gap-2.5 text-sm font-semibold tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
            <FileText size={17} strokeWidth={2} />
          </span>
          DocSpace
        </div>
        <div className="relative max-w-sm">
          <p className="text-[28px] font-semibold leading-tight tracking-tight">
            Write, organize, and share documents with your whole team.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-white/60">
            One workspace for drafting rich documents, importing existing files, and controlling exactly who can view
            or edit them.
          </p>
        </div>
        <div className="relative flex gap-6 text-xs text-white/50">
          <span>Rich-text editing</span>
          <span>File import</span>
          <span>Granular sharing</span>
        </div>
      </div>

      <div className="flex items-center justify-center bg-bg px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 text-sm font-semibold tracking-tight lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
              <FileText size={17} strokeWidth={2} />
            </span>
            DocSpace
          </div>
          <div className="rounded-2xl border border-border bg-surface p-8 shadow-sm">{children}</div>
        </div>
      </div>
    </div>
  );
}
