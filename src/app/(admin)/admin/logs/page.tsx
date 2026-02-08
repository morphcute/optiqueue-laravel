import { prisma } from "@/lib/prisma";
import { format } from "date-fns";
import { 
  History, 
  Search, 
  Filter, 
  LogIn, 
  LogOut, 
  UserCog, 
  Phone, 
  Megaphone,
  ShieldAlert,
  CalendarClock
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const dynamic = 'force-dynamic';

async function getLogs() {
  const logs = await prisma.userLog.findMany({
    take: 100,
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          Name: true,
          Role: true,
          Username: true,
        },
      },
    },
  });
  return logs;
}

function getActionIcon(action: string) {
  switch (action) {
    case "LOGIN":
      return <LogIn className="w-4 h-4 text-emerald-500" />;
    case "LOGOUT":
      return <LogOut className="w-4 h-4 text-gray-500" />;
    case "UPDATE_PROFILE":
    case "CHANGE_PASSWORD":
      return <UserCog className="w-4 h-4 text-orange-500" />;
    case "CALL_TICKET":
    case "TRANSFER_TICKET":
      return <Phone className="w-4 h-4 text-blue-500" />;
    case "ANNOUNCE_TICKET":
      return <Megaphone className="w-4 h-4 text-purple-500" />;
    case "ABUSE_DETECTED":
      return <ShieldAlert className="w-4 h-4 text-red-500" />;
    default:
      return <History className="w-4 h-4 text-muted-foreground" />;
  }
}

function getActionColor(action: string) {
  if (action.includes("LOGIN")) return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
  if (action.includes("LOGOUT")) return "bg-gray-500/10 text-gray-500 border-gray-500/20";
  if (action.includes("UPDATE")) return "bg-orange-500/10 text-orange-500 border-orange-500/20";
  if (action.includes("CALL") || action.includes("TRANSFER")) return "bg-blue-500/10 text-blue-500 border-blue-500/20";
  if (action.includes("ABUSE") || action.includes("BAN")) return "bg-red-500/10 text-red-500 border-red-500/20";
  return "bg-secondary text-secondary-foreground border-border";
}

export default async function LogHistoryPage() {
  const logs = await getLogs();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <History className="w-6 h-6 text-primary" />
            Log History
          </h1>
          <p className="text-muted-foreground text-sm">
            Monitor user actions and system events.
          </p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-3 items-center justify-between bg-muted/30">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search logs..." 
              className="w-full pl-9 pr-4 py-2 bg-background border border-border rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
            />
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button className="flex items-center gap-2 px-3 py-2 bg-background border border-border rounded-lg text-sm hover:bg-muted transition-colors">
              <Filter className="w-4 h-4 text-muted-foreground" />
              Filter
            </button>
            <button className="flex items-center gap-2 px-3 py-2 bg-background border border-border rounded-lg text-sm hover:bg-muted transition-colors">
              <CalendarClock className="w-4 h-4 text-muted-foreground" />
              Date Range
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground uppercase text-xs font-semibold">
              <tr>
                <th className="px-6 py-3">Timestamp</th>
                <th className="px-6 py-3">User</th>
                <th className="px-6 py-3">Action</th>
                <th className="px-6 py-3">Details</th>
                <th className="px-6 py-3">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                    No logs found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-muted-foreground">
                      {format(new Date(log.createdAt), "MMM d, yyyy h:mm a")}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                          {log.user.Name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{log.user.Name}</p>
                          <p className="text-xs text-muted-foreground">@{log.user.Username} • {log.user.Role}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="outline" className={`gap-1.5 px-2.5 py-1 ${getActionColor(log.action)}`}>
                        {getActionIcon(log.action)}
                        {log.action.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 max-w-xs truncate text-muted-foreground" title={log.details || ""}>
                      {log.details ? log.details.replace(/["{}]/g, " ") : "-"}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground font-mono text-xs">
                      {log.ipAddress || "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        <div className="p-4 border-t border-border bg-muted/30 text-xs text-muted-foreground text-center">
          Showing recent 100 logs
        </div>
      </div>
    </div>
  );
}
