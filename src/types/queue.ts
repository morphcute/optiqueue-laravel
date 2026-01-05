export interface CounterData {
  CountersID: number;
  counterName: string;
  status: string;
  AssignedService: number;
}

export interface CallData {
  CallID: number;
  CounterName: string;
  CountersID: number;
  Prefix: string;
  TicketNumber: string;
  ServiceName: string;
}

export interface Video {
  id: number;
  title: string;
  url: string;
  isLoop: number;
  isSelected: number;
}

export type DisplayLayout = "design1" | "design2" | "design3" | "design4";

export interface DisplayData {
  [key: number]: { service: string; ticket: string };
}

export interface DepartmentTickets {
  [key: string]: string[];
}
