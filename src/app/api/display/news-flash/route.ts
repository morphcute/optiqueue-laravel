import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const settings = await prisma.loginSettings.findFirst({
      where: { id: 1 },
      select: { newsFlashEnabled: true },
    });

    const items = await prisma.newsFlashItem.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      enabled: settings?.newsFlashEnabled ?? true,
      items,
    });
  } catch (error) {
    console.error("Error fetching news flash:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { message } = await req.json();

    const newItem = await prisma.newsFlashItem.create({
      data: {
        message,
        active: true,
      },
    });

    return NextResponse.json(newItem);
  } catch (error) {
    console.error("Error creating news flash item:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, message, active, global, enabled } = body;

    if (global) {
      // Update global enabled status
      const settings = await prisma.loginSettings.upsert({
        where: { id: 1 },
        update: { newsFlashEnabled: enabled },
        create: { id: 1, newsFlashEnabled: enabled },
      });
      return NextResponse.json(settings);
    } else {
      // Update specific item
      const updatedItem = await prisma.newsFlashItem.update({
        where: { id },
        data: {
          message,
          active,
        },
      });
      return NextResponse.json(updatedItem);
    }
  } catch (error) {
    console.error("Error updating news flash:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID required" }, { status: 400 });
    }

    await prisma.newsFlashItem.delete({
      where: { id: Number(id) },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting news flash item:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
