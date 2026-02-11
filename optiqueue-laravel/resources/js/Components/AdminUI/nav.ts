import {
    BarChart2,
    Briefcase,
    ClipboardList,
    GraduationCap,
    Home,
    MessageCircle,
    Monitor,
    Phone,
    Settings,
    Users,
    Video,
} from 'lucide-react';

export type ChildItem = { title: string; href: string };

export type NavItem =
    | {
          id: string;
          title: string;
          href: string;
          icon: any;
          roles: string[];
      }
    | {
          id: string;
          title: string;
          icon: any;
          items: ChildItem[];
          roles: string[];
      };

export type NavGroup = {
    label: string;
    items: NavItem[];
};

export const navGroups: NavGroup[] = [
    {
        label: 'MAIN',
        items: [
            {
                id: 'dash',
                title: 'Overview',
                href: '/dashboard',
                icon: Home,
                roles: ['Administrator', 'Staff'],
            },
            {
                id: 'chat',
                title: 'Support Chat',
                href: '/chat',
                icon: MessageCircle,
                roles: ['Administrator', 'Staff', 'Student'],
            },
            {
                id: 'call',
                title: 'Call System',
                icon: Phone,
                roles: ['Staff', 'Administrator'],
                items: [
                    { title: 'Queue Management', href: '/call/queue' },
                    { title: 'Call Window', href: '/call/window' },
                ],
            },
            {
                id: 'usr',
                title: 'Users',
                icon: Users,
                roles: ['Administrator'],
                items: [
                    { title: 'All Users', href: '/users/user' },
                    { title: 'Banned Users', href: '/users/banned' },
                    { title: 'Add User', href: '/users/new' },
                    { title: 'Import Students', href: '/users/import-student-list' },
                ],
            },
        ],
    },
    {
        label: 'ADMIN',
        items: [
            {
                id: 'dept',
                title: 'Departments',
                icon: GraduationCap,
                roles: ['Administrator'],
                items: [
                    { title: 'Department List', href: '/department/departments' },
                    { title: 'Add Department', href: '/department/new' },
                ],
            },
            {
                id: 'svc',
                title: 'Services',
                icon: Briefcase,
                roles: ['Administrator'],
                items: [
                    { title: 'Services List', href: '/services/service' },
                    { title: 'Add Service', href: '/services/new' },
                ],
            },
            {
                id: 'ctr',
                title: 'Counters',
                icon: ClipboardList,
                roles: ['Administrator'],
                items: [
                    { title: 'Counter List', href: '/counter/counters' },
                    { title: 'Add Counter', href: '/counter/new' },
                ],
            },
            {
                id: 'settings',
                title: 'Settings',
                icon: Settings,
                roles: ['Administrator'],
                items: [
                    { title: 'Login Settings', href: '/settings/login' },
                    { title: 'Log History', href: '/admin/logs' },
                ],
            },
        ],
    },
    {
        label: 'ANALYTICS',
        items: [
            {
                id: 'graph',
                title: 'Statistics',
                icon: BarChart2,
                roles: ['Administrator'],
                items: [
                    { title: 'Daily Report', href: '/monthly-graph/daily' },
                    { title: 'Monthly Report', href: '/monthly-graph/monthly' },
                ],
            },
        ],
    },
    {
        label: 'MEDIA & DISPLAY',
        items: [
            {
                id: 'ads',
                title: 'Advertisements',
                icon: Video,
                roles: ['Administrator'],
                items: [
                    { title: 'Video List', href: '/video-advertisement/list' },
                    { title: 'Upload Video', href: '/video-advertisement/new' },
                ],
            },
            {
                id: 'disp',
                title: 'Display Screen',
                icon: Monitor,
                roles: ['Administrator'],
                items: [
                    { title: 'Layout Settings', href: '/display/layout' },
                    { title: 'News Ticker', href: '/display/news-flash' },
                ],
            },
        ],
    },
];
