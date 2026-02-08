import type { LoginSettings } from "@/types/login-settings";

export function LoginPreviewCard({ settings }: { settings: LoginSettings }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950 overflow-hidden">
      <div className="bg-gradient-to-r from-red-800 to-red-900 px-5 py-4">
        <div className="flex items-center gap-3">
          {settings.logoUrl ? (
            <div className="h-9 w-9 overflow-hidden rounded-xl bg-white/10">
              <img src={settings.logoUrl} alt="Logo" className="h-full w-full object-cover" />
            </div>
          ) : (
            <div className="h-9 w-9 rounded-xl bg-white/10" />
          )}
          <div>
            <div className="text-sm font-semibold text-white">{settings.title}</div>
            <div className="text-[11px] text-red-100 line-clamp-1">{settings.description}</div>
          </div>
        </div>
      </div>
      <div className="p-5">
        <div className="text-lg font-bold text-slate-950 dark:text-white">{settings.loginHeading}</div>
        <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">{settings.loginSubtext}</div>

        <div className="mt-5 grid gap-3">
          <div className="h-10 rounded-lg bg-slate-100 dark:bg-slate-900" />
          <div className="h-10 rounded-lg bg-slate-100 dark:bg-slate-900" />
          <div
            className="h-10 rounded-lg"
            style={{ backgroundColor: settings.primaryColor || "#7f1d1d" }}
          />
        </div>

        <div className="mt-5 text-center text-[11px] text-slate-500 dark:text-slate-400">
          {settings.footerText}
        </div>
      </div>
    </div>
  );
}

