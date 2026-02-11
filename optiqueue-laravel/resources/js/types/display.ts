export type CounterData = {
    CountersID: number;
    counterName: string;
    status: string;
};

export type CallData = {
    CallID: number;
    CounterName: string;
    CountersID: number;
    Prefix: string;
    TicketNumber: string;
    ServiceName: string;
};

export type Video = {
    id: number;
    title: string;
    url: string;
    isLoop: number;
    isSelected: number;
};

export type DisplayLayout = 'design1' | 'design2' | 'design3' | 'design4';

export type DisplayData = {
    [key: number]: { service: string; ticket: string };
};

export type DepartmentTickets = {
    [key: string]: string[];
};

