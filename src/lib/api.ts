// lib/api.ts - COMPLETE VERSION with Department Support and FIXED TIMEZONE

import "server-only";
import { prisma } from "@/lib/prisma";
import { getManilaDayBounds } from "@/utils/time";

export type DashboardStats = {
  todayQueued: number;
  todayMissed: number;
  todayServed: number;
  totalServed: number;
  activeQueue: number;
  avgWaitTime: number;
  peakHour: string;
  asOf: string;
  departmentId?: number;
  departmentName?: string;
};

export type MonthlyAnalytics = {
  data: Array<{
    month: string;
    month_num: number;
    count: number;
  }>;
  year: string;
};

function calculateAverageWaitTime(calls: any[]): number {
  if (calls.length === 0) return 0;

  const totalWaitTime = calls.reduce((sum, call) => {
    if (call.CalledDateTime && call.AnnouncedDateTime) {
      const waitMs = new Date(call.AnnouncedDateTime).getTime() - new Date(call.CalledDateTime).getTime();
      return sum + Math.max(0, waitMs);
    }
    return sum;
  }, 0);

  const avgWaitMs = totalWaitTime / calls.length;
  return Math.round(avgWaitMs / 60000);
}

function calculatePeakHour(calls: any[]): string {
  if (calls.length === 0) return "N/A";

  const hourCounts: { [key: number]: number } = {};

  calls.forEach((call) => {
    const date = new Date(call.CalledDateTime);
    
    // ✅ FIX: Convert to Manila timezone hour
    const manilaHour = parseInt(
      date.toLocaleString("en-US", {
        timeZone: "Asia/Manila",
        hour: "numeric",
        hour12: false,
      })
    );
    
    hourCounts[manilaHour] = (hourCounts[manilaHour] || 0) + 1;
  });

  let peakHour = 0;
  let maxCalls = 0;

  for (const [hour, count] of Object.entries(hourCounts)) {
    if (count > maxCalls) {
      maxCalls = count;
      peakHour = parseInt(hour);
    }
  }

  const startHour = peakHour;
  const endHour = Math.min(peakHour + 2, 23);

  const formatHour = (h: number) => {
    if (h === 0) return "12 AM";
    if (h === 12) return "12 PM";
    if (h < 12) return `${h} AM`;
    return `${h - 12} PM`;
  };

  return `${formatHour(startHour)}-${formatHour(endHour)}`;
}

/**
 * Fetch dashboard statistics
 * @param departmentId - Optional department ID to filter by
 */
export async function fetchDashboardStats(departmentId?: number): Promise<DashboardStats> {
  const { startOfDay, endOfDay } = getManilaDayBounds();
  const now = new Date();

  // Get service IDs for this department if filtered
  let serviceIds: number[] | undefined;
  let departmentName: string | undefined;

  if (departmentId) {
    const services = await prisma.service.findMany({
      where: { departmentId },
      select: { ServiceID: true },
    });
    serviceIds = services.map(s => s.ServiceID);

    // Get department name
    const dept = await prisma.department.findUnique({
      where: { departmentId },
      select: { name: true },
    });
    departmentName = dept?.name;
  }

  // Build base where clause
  const baseWhere = {
    CreatedDateTime: { gte: startOfDay, lte: endOfDay },
  };

  // Add service filter if department is specified
  const whereWithDept = serviceIds && serviceIds.length > 0
    ? {
        ...baseWhere,
        OR: [
          {
            TransferredTicket: 0,
            ServiceID: { in: serviceIds },
          },
          {
            TransferredTicket: 1,
            TransferredServiceID: { in: serviceIds },
          },
        ],
      }
    : baseWhere;

  // Total queued today (all non-missed)
  const todayQueued = await prisma.queue.count({ 
    where: { 
      ...whereWithDept,
      Missed: 0
    } 
  });

  // Active queue = waiting (Called = 0, Missed = 0)
  const activeQueue = await prisma.queue.count({
    where: {
      ...whereWithDept,
      Called: 0,
      Missed: 0,
    },
  });

  // Today served = Called = 1, Missed = 0
  const todayServed = await prisma.queue.count({
    where: {
      ...whereWithDept,
      Called: 1,
      Missed: 0,
    },
  });

  // Total served all time for this department
  const allTimeWhere = serviceIds && serviceIds.length > 0
    ? {
        OR: [
          {
            TransferredTicket: 0,
            ServiceID: { in: serviceIds },
          },
          {
            TransferredTicket: 1,
            TransferredServiceID: { in: serviceIds },
          },
        ],
      }
    : {};

  const totalServed = await prisma.queue.count({
    where: {
      ...allTimeWhere,
      Called: 1,
      Missed: 0,
    },
  });

  // Today missed
  const todayMissed = await prisma.queue.count({ 
    where: { 
      ...whereWithDept,
      Missed: 1
    } 
  });

  // Today's calls for wait time + peak hour
  // Filter calls by service if department is specified
  let callsWhere: any = {
    CalledDateTime: { gte: startOfDay, lte: endOfDay },
  };

  if (serviceIds && serviceIds.length > 0) {
    callsWhere.queue = {
      OR: [
        {
          TransferredTicket: 0,
          ServiceID: { in: serviceIds },
        },
        {
          TransferredTicket: 1,
          TransferredServiceID: { in: serviceIds },
        },
      ],
    };
  }

  const todaysCalls = await prisma.call.findMany({
    where: callsWhere,
    select: {
      CalledDateTime: true,
      AnnouncedDateTime: true,
    }
  });

  const avgWaitTime = calculateAverageWaitTime(todaysCalls);
  const peakHour = calculatePeakHour(todaysCalls);

  return {
    todayQueued,
    todayServed,
    todayMissed,
    totalServed,
    activeQueue,
    avgWaitTime,
    peakHour,
    asOf: now.toISOString(),
    departmentId,
    departmentName,
  };
}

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

  return departments.map(dept => ({
    departmentId: dept.departmentId,
    name: dept.name,
    datecreated: dept.datecreated.toLocaleDateString(),
    status: dept.status
  }));
}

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
      datecreated: true,
      DefaultNumber: true,
      Instructions: true,
      department: {
        select: {
          name: true
        }
      }
    },
    orderBy: { Name: 'asc' }
  });

  return services.map(service => ({
    ServiceID: service.ServiceID,
    Name: service.Name,
    departmentId: service.departmentId,
    departmentName: service.department?.name || "N/A",
    Prefix: service.Prefix,
    status: service.status,
    datecreated: service.datecreated.toLocaleDateString(),
    DefaultNumber: service.DefaultNumber,
    Instructions: service.Instructions || "",
  }));
}

export async function fetchCounters() {
  const counters = await prisma.counter.findMany({
    select: {
      CountersID: true,
      Name: true,
      AssignedService: true,
      AssignedService1: true,
      AssignedService2: true,
      AssignedService3: true,
      AssignedService4: true,
      status: true,
    },
    orderBy: { Name: "asc" },
  });

  const serviceIds = Array.from(
    new Set(
      counters
        .flatMap((c) => [
          c.AssignedService,
          c.AssignedService1,
          c.AssignedService2,
          c.AssignedService3,
          c.AssignedService4,
        ])
        .filter((id): id is number => Boolean(id) && id !== 0)
    )
  );

  let serviceMap = new Map<number, string>();
  if (serviceIds.length > 0) {
    const services = await prisma.service.findMany({
      where: { ServiceID: { in: serviceIds } },
      select: { ServiceID: true, Name: true },
    });
    serviceMap = new Map(services.map((s) => [s.ServiceID, s.Name]));
  }

  let userMap = new Map<number, { UserID: number; Name: string }>();
  const counterIds = counters.map((c) => c.CountersID);
  if (counterIds.length > 0) {
    const users = await prisma.user.findMany({
      where: { AssignedCounterID: { in: counterIds } },
      select: { UserID: true, Name: true, AssignedCounterID: true },
    });
    userMap = new Map(users.map((u) => [u.AssignedCounterID, { UserID: u.UserID, Name: u.Name }]));
  }

  return counters.map((counter) => ({
    CountersID: counter.CountersID,
    counterName: counter.Name,
    status: counter.status,
    AssignedService: counter.AssignedService,
    AssignedService1: counter.AssignedService1,
    AssignedService2: counter.AssignedService2,
    AssignedService3: counter.AssignedService3,
    AssignedService4: counter.AssignedService4,
    serviceName: counter.AssignedService
      ? serviceMap.get(counter.AssignedService) || null
      : null,
    serviceName1: counter.AssignedService1
      ? serviceMap.get(counter.AssignedService1) || null
      : null,
    serviceName2: counter.AssignedService2
      ? serviceMap.get(counter.AssignedService2) || null
      : null,
    serviceName3: counter.AssignedService3
      ? serviceMap.get(counter.AssignedService3) || null
      : null,
    serviceName4: counter.AssignedService4
      ? serviceMap.get(counter.AssignedService4) || null
      : null,
    assignedUserId: userMap.get(counter.CountersID)?.UserID || null,
    assignedUserName: userMap.get(counter.CountersID)?.Name || null,
  }));
}

export async function fetchUsers() {
  const users = await prisma.user.findMany({
    select: {
      UserID: true,
      Name: true,
      Username: true,
      Email: true,
      Role: true,
      status: true,
      LoggedIn: true,
      total_queues_created: true,
      total_no_shows: true,
      AssignedCounterID: true,
      student_id: true,
      suspended_until: true,
    },
    orderBy: { Name: "asc" },
  });

  const counterIds = Array.from(
    new Set(users.map((u) => u.AssignedCounterID).filter((id) => id && id !== 0)),
  );

  let counterMap = new Map<number, string>();
  if (counterIds.length > 0) {
    const counters = await prisma.counter.findMany({
      where: { CountersID: { in: counterIds } },
      select: { CountersID: true, Name: true },
    });
    counterMap = new Map(counters.map((c) => [c.CountersID, c.Name]));
  }

  return users.map((user) => ({
    UserID: user.UserID,
    Name: user.Name,
    Username: user.Username,
    Email: user.Email,
    Role: user.Role,
    status: user.status,
    LoggedIn: user.LoggedIn,
    total_queues_created: user.total_queues_created,
    total_no_shows: user.total_no_shows,
    AssignedCounterID: user.AssignedCounterID,
    AssignedCounterName: user.AssignedCounterID
      ? counterMap.get(user.AssignedCounterID) || null
      : null,
    student_id: user.student_id,
    suspended_until: user.suspended_until,
  }));
}

export async function fetchMonthlyAnalytics(year?: string): Promise<MonthlyAnalytics> {
  const targetYear = year || new Date().toLocaleString("en-PH", { 
    timeZone: "Asia/Manila",
    year: "numeric"
  });
  
  const startDate = new Date(`${targetYear}-01-01T00:00:00+08:00`);
  const endDate = new Date(`${parseInt(targetYear) + 1}-01-01T00:00:00+08:00`);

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
        month: date.toLocaleDateString('en-US', { 
          timeZone: 'Asia/Manila',
          month: 'short' 
        }),
        month_num: parseInt(date.toLocaleDateString('en-US', { 
          timeZone: 'Asia/Manila',
          month: 'numeric' 
        })),
        count: item._count.QueueID
      };
    }),
    year: targetYear
  };
}