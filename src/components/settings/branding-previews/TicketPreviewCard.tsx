import type { LoginSettings } from "@/types/login-settings";

export function TicketPreviewCard({ settings }: { settings: LoginSettings }) {
  const lines = [
    settings.ticketHeaderLine1,
    settings.ticketHeaderLine2,
  ].filter(Boolean);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950 overflow-hidden">
      <div className="p-5">
        <div className="text-center">
          {settings.logoUrl ? (
            <div className="mx-auto mb-3 h-10 w-10 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900">
              <img src={settings.logoUrl} alt="Logo" className="h-full w-full object-cover" />
            </div>
          ) : (
            <div className="mx-auto mb-3 h-10 w-10 rounded-full bg-gradient-to-br from-red-700 to-red-900" />
          )}
          <div className="space-y-0.5">
            {lines.map((l) => (
              <div key={l} className="text-[11px] font-bold tracking-wide text-slate-950 dark:text-slate-50">
                {l}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 border-y border-dashed border-slate-900/40 py-4 text-center dark:border-slate-50/30">
          <div className="text-[10px] text-slate-700 dark:text-slate-200">Ticket Number</div>
          <div className="mt-1 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
            PRY1002
          </div>
          <div className="mt-1 text-[10px] text-slate-600 dark:text-slate-300">02/08/2026, 11:45 AM</div>
        </div>

        <div className="mt-4 space-y-2 text-[11px] text-slate-800 dark:text-slate-200">
          <div>
            <span className="font-semibold">Dept:</span> REGISTRAR
          </div>
          <div>
            <span className="font-semibold">Service:</span> PRIORITY-REGISTRAR
          </div>
          <div>
            <span className="font-semibold">Waiting ahead:</span> 1
          </div>
          <div>
            <span className="font-semibold">Position in queue:</span> #2
          </div>
        </div>

        <div className="mt-4 border-t border-dashed border-slate-900/40 pt-3 text-center text-[10px] text-slate-700 dark:border-slate-50/30 dark:text-slate-200">
          <div className="font-semibold">Track your queue online:</div>
          <div className="mt-1 text-[11px] font-bold text-slate-950 dark:text-white">
            {settings.publicQueueUrl || "optiqueue.online/public-queue"}
          </div>
        </div>
      </div>
    </div>
  );
}
