// ============================================
// src/lib/api.ts - COMPLETE DIRECT PRISMA
// Covers: dashboard, departments, services, counters, users
// ============================================
import "server-only";
import { prisma } from "@/lib/prisma";

export type DashboardStats = {
  todayQueued: number;
  todayMissed: number;
  todayServed: number;
  totalServed: number;
  activeQueue: number;
  asOf: string;
};

export type MonthlyAnalytics = {
  data: Array<{
    month: string;
    month_num: number;
    count: number;
  }>;
  year: string;
};

// ✅ DASHBOARD - All metrics
export async function fetchDashboardStats(): Promise<DashboardStats> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const now = new Date();

  const [todayQueued, todayServed, totalServed, todayMissed] = await Promise.all([
    prisma.queue.count({ where: { CreatedDateTime: { gte: today } } }),
    prisma.call.count({ where: { CalledDateTime: { gte: today } } }),
    prisma.call.count(),
    prisma.queue.count({ where: { CreatedDateTime: { gte: today }, was_no_show: true } })
  ]);

  const activeQueue = Math.max(0, todayQueued - todayServed);

  return {
    todayQueued,
    todayServed,
    todayMissed,
    totalServed,
    activeQueue,
    asOf: now.toISOString()
  };
}

// ✅ DEPARTMENTS - With service count
export async function fetchDepartments() {
  return prisma.department.findMany({
    include: {
      _count: { select: { services: true } }
    },
    orderBy: { name: 'asc' }
  });
}

// ✅ SERVICES - With department info
export async function fetchServices(departmentId?: number) {
  const where = departmentId ? { departmentId } : {};
  return prisma.service.findMany({
    where,
    include: { 
      department: {
        select: { name: true }
      }
    },
    orderBy: { Name: 'asc' }
  });
}

// ✅ COUNTERS - With service info
export async function fetchCounters() {
  return prisma.counter.findMany({
    include: {
      service: {
        select: { Name: true }
      }
    },
    orderBy: { Name: 'asc' }
  });
}

// ✅ USERS - Admin view
export async function fetchUsers() {
  return prisma.user.findMany({
    select: {
      UserID: true,
      Name: true,
      Username: true,
      Email: true,
      Role: true,
      status: true,
      LoggedIn: true,
      total_queues_created: true,
      total_no_shows: true
    },
    orderBy: { Name: 'asc' }
  });
}

// ✅ MONTHLY ANALYTICS
export async function fetchMonthlyAnalytics(year?: string): Promise<MonthlyAnalytics> {
  const targetYear = year || new Date().getFullYear().toString();
  const startDate = new Date(`${targetYear}-01-01`);
  const endDate = new Date(`${parseInt(targetYear) + 1}-01-01`);

  const monthlyData = await prisma.queue.groupBy({
    by: ['CreatedDateTime'],
    _count: { QueueID: true },
    where: {
      CreatedDateTime: {
        gte: startDate,
        lt: endDate
      }
    },
    orderBy: { CreatedDateTime: 'asc' }
  });

  return {
    data: monthlyData.map(item => {
      const date = new Date(item.CreatedDateTime);
      return {
        month: date.toLocaleDateString('en-US', { month: 'short' }),
        month_num: date.getMonth() + 1,
        count: item._count.QueueID
      };
    }),
    year: targetYear
  };
}
