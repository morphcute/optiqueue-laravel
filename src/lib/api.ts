// ============================================
// src/lib/api.ts - FIXED FOR ALL TABLES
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

// ✅ DASHBOARD - Perfect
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

// ✅ DEPARTMENTS - FIXED: Plain object + string date
export async function fetchDepartments() {
  const departments = await prisma.department.findMany({
    select: {
      departmentId: true,
      name: true,
      datecreated: true,
      status: true
    },
    orderBy: { name: 'asc' }
  });

  // ✅ Transform Date → string for DepartmentTable
  return departments.map(dept => ({
    departmentId: dept.departmentId,
    name: dept.name,
    datecreated: dept.datecreated.toLocaleDateString(),  // ✅ string
    status: dept.status
  }));
}

// ✅ SERVICES - FIXED: Plain object + string date
export async function fetchServices(departmentId?: number) {
  const where = departmentId ? { departmentId } : {};
  const services = await prisma.service.findMany({
    where,
    select: {
      ServiceID: true,
      Name: true,
      departmentId: true,
      Prefix: true,
      status: true,
      datecreated: true
    },
    orderBy: { Name: 'asc' }
  });

  // ✅ Transform Date → string
  return services.map(service => ({
    ServiceID: service.ServiceID,
    Name: service.Name,
    departmentId: service.departmentId,
    Prefix: service.Prefix,
    status: service.status,
    datecreated: service.datecreated.toLocaleDateString()  // ✅ string
  }));
}

// ✅ COUNTERS - FIXED: Plain object
export async function fetchCounters() {
  const counters = await prisma.counter.findMany({
    select: {
      CountersID: true,
      Name: true,
      AssignedService: true,
      status: true
    },
    orderBy: { Name: 'asc' }
  });

  return counters.map(counter => ({
    CountersID: counter.CountersID,
    Name: counter.Name,
    AssignedService: counter.AssignedService,
    status: counter.status
  }));
}

// ✅ USERS - Perfect (no dates)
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

// ✅ MONTHLY ANALYTICS - Perfect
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
