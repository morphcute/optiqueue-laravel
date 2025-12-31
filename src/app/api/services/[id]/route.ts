// src/app/api/services/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const serviceId = Number(id);

    if (!Number.isFinite(serviceId) || serviceId <= 0) {
      return NextResponse.json({ error: "Invalid service id" }, { status: 400 });
    }

    const service = await prisma.service.findUnique({
      where: { ServiceID: serviceId },
    });

    if (!service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    return NextResponse.json({ service }, { status: 200 });
  } catch (err) {
    console.error("GET /api/services/[id] error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
