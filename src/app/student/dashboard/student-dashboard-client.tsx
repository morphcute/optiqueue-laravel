"use client";

import useSWR, { useSWRConfig } from "swr";
import { RecentTicketsCard } from "@/components/student/recent-tickets-card";

type TicketStatus =
  | "waiting"
  | "called"
  | "serving"
  | "completed"
  | "no_show"
  | "canceled";

type Ticket = {
  id: number;
  ticketNumber: string;
  serviceName: string;
  departmentName: string;
  createdAt: string;
  status: TicketStatus;
};

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface Props {
  initialTickets: Ticket[];
}

export function StudentDashboardClient({ initialTickets }: Props) {
  const { mutate } = useSWRConfig();

  const { data } = useSWR<Ticket[]>("/api/student/recent-tickets", fetcher, {
    fallbackData: initialTickets,
    refreshInterval: 0,
  });

  // expose a helper the VirtualQueue can call after join
  if (typeof window !== "undefined") {
    (window as any).refreshRecentTickets = () =>
      mutate("/api/student/recent-tickets");
  }

  if (!data || data.length === 0) return null;

  return (
    <section className="mt-6">
      <RecentTicketsCard tickets={data} />
    </section>
  );
}
