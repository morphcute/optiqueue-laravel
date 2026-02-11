export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at?: string;
}

export interface Department {
    id: number;
    name: string;
    status?: string;
    created?: string;
    createdAt?: string;
}

export interface Service {
    ServiceID: number;
    Name: string;
    Prefix: string;
    DefaultNumber?: number;
    status?: string;
    departmentId?: number;
    departmentName?: string;
    created?: string;
    createdAt?: string;
    Instructions?: string;
}

export interface TicketData {
    ticketNumber: string;
    waiting: number;
    token: string;
    queueId: number;
    position: number;
    preferredPrefix: string;
}

export interface LoginSettings {
    appName?: string;
    logoUrl: string | null;
    bannerUrl: string | null;
    kioskBannerUrl: string | null;
    faviconUrl: string | null;
    title: string;
    welcomeTitle: string;
    description: string;
    backgroundUrl: string;
    bannerText: string;
    
    // Login page
    loginHeading: string;
    loginSubtext: string;
    
    // Feature cards
    feature1Title: string;
    feature1Desc: string;
    feature1Icon: string;
    
    feature2Title: string;
    feature2Desc: string;
    feature2Icon: string;
    
    feature3Title: string;
    feature3Desc: string;
    feature3Icon: string;
    
    // Register page
    registerHeading: string;
    registerSubtext: string;
    
    // Footer
    footerText: string;
    
    // Brand colors
    primaryColor: string;
    accentColor: string;

    // Kiosk / users-ticket steps
    kioskTitle: string;
    kioskWelcomeText: string;
    kioskWelcomeSubtext: string;
    ticketHeaderLine1: string;
    ticketHeaderLine2: string;
    ticketHeaderLine3: string;
    publicQueueUrl: string;
}

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User;
    };
};