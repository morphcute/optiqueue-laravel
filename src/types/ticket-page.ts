
export interface Department {
  departmentId: number;
  name: string;
}

export interface Service {
  ServiceID: number;
  Name: string;
  Prefix: string;
  DefaultNumber: number;
}

export interface TicketData {
  ticketNumber: string;
  waiting: number;
  token: string;
  queueId: number;
  position: number;
  preferredPrefix: string;
}

export type TicketMethod = "print" | "mobile" | null;