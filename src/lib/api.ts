// ============================================
// src/lib/api.ts - COMPLETE & FIXED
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

// ============================================
// HELPER: Get Manila day bounds (FIXED)
// ============================================
function getManilaDayBounds() {
  // Get timestamp now
  const now = new Date();
  
  // Format as Manila time string (YYYY-MM-DD)
  const manilaFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  
  const manilaDateString = manilaFormatter.format(now);
  
  // Create UTC dates from Manila date string
  // Manila is UTC+8, so we need to calculate the correct UTC boundaries
  const [year, month, day] = manilaDateString.split("-");
  
  // Manila start (00:00 Manila = 16:00 previous day UTC)
  const startManila = new Date(`${year}-${month}-${day}T00:00:00+08:00`);
  
  // Manila end (23:59:59 Manila = 15:59:59 next day UTC)
  const endManila = new Date(`${year}-${month}-${day}T23:59:59.999+08:00`);
  
  return {
    startManila,
    endManila,
  };
}

// ============================================
// DASHBOARD - Uses Manila timezone
// ============================================
export async function fetchDashboardStats(): Promise<DashboardStats> {
  const { startManila, endManila } = getManilaDayBounds();
  const now = new Date();

  const [todayQueued, todayServed, totalServed, todayMissed] = await Promise.all([
    prisma.queue.count({ 
      where: { CreatedDateTime: { gte: startManila, lte: endManila } } 
    }),
    prisma.call.count({ 
      where: { CalledDateTime: { gte: startManila, lte: endManila } } 
    }),
    prisma.call.count(),
    prisma.queue.count({ 
      where: { 
        CreatedDateTime: { gte: startManila, lte: endManila },
        was_no_show: true 
      } 
    })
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

// ============================================
// DEPARTMENTS
// ============================================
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

// ============================================
// SERVICES - Includes Instructions & DefaultNumber
// ============================================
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
      DefaultNumber: true,      // ✅ Included
      Instructions: true,        // ✅ Included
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
    DefaultNumber: service.DefaultNumber,        // ✅ Included
    Instructions: service.Instructions || "",    // ✅ Included
  }));
}

// ============================================
// COUNTERS - Fetches service names & assigned users
// ============================================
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

  // Get all service IDs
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

  // Get users assigned to these counters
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

// ============================================
// USERS - Now includes assigned counter information
// ============================================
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
      AssignedCounterID: true, // ✅ Added
    },
    orderBy: { Name: 'asc' }
  });

  // Get all unique counter IDs
  const counterIds = Array.from(
    new Set(users.map(u => u.AssignedCounterID).filter(id => id && id !== 0))
  );

  // Fetch counter names if we have IDs
  let counterMap = new Map<number, string>();
  if (counterIds.length > 0) {
    const counters = await prisma.counter.findMany({
      where: { CountersID: { in: counterIds } },
      select: { CountersID: true, Name: true }
    });
    counterMap = new Map(counters.map(c => [c.CountersID, c.Name]));
  }

  // Map users with counter names
  return users.map(user => ({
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
      : null
  }));
}

// ============================================
// MONTHLY ANALYTICS - Uses Manila timezone
// ============================================
export async function fetchMonthlyAnalytics(year?: string): Promise<MonthlyAnalytics> {
  const targetYear = year || new Date().toLocaleString("en-PH", { 
    timeZone: "Asia/Manila",
    year: "numeric"
  });
  
  // Create date bounds in Manila timezone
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
        month: date.toLocaleDateString('en-US', { month: 'short' }),
        month_num: date.getMonth() + 1,
        count: item._count.QueueID
      };
    }),
    year: targetYear
  };
}