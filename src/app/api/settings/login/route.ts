import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { parseLoginSettingsPayload } from "@/lib/login-branding-settings";

type LoginBrandingSettings = {
  logoUrl: string | null;
  kioskBannerUrl: string | null;
  faviconUrl: string | null;
  title: string;
  welcomeTitle: string;
  description: string;
  backgroundUrl: string;
  bannerText: string;
  loginHeading: string;
  loginSubtext: string;
  feature1Title: string;
  feature1Desc: string;
  feature1Icon: string;
  feature2Title: string;
  feature2Desc: string;
  feature2Icon: string;
  feature3Title: string;
  feature3Desc: string;
  feature3Icon: string;
  registerHeading: string;
  registerSubtext: string;
  footerText: string;
  primaryColor: string;
  accentColor: string;
  kioskTitle: string;
  kioskWelcomeText: string;
  kioskWelcomeSubtext: string;
  ticketHeaderLine1: string;
  ticketHeaderLine2: string;
  ticketHeaderLine3: string;
  publicQueueUrl: string;
};

function isAdminRole(role: unknown): boolean {
  if (typeof role !== "string") return false;
  const r = role.toLowerCase();
  return r === "admin" || r === "administrator";
}

function mapDbToSettings(db: any): LoginBrandingSettings {
  return {
    logoUrl: db.logoUrl ?? null,
    kioskBannerUrl: db.kioskBannerUrl ?? null,
    faviconUrl: db.faviconUrl ?? null,
    title: db.title,
    welcomeTitle: db.welcomeTitle ?? db.title,
    description: db.description,
    backgroundUrl: db.backgroundUrl,
    bannerText: db.bannerText,
    loginHeading: db.loginHeading,
    loginSubtext: db.loginSubtext,
    feature1Title: db.feature1Title,
    feature1Desc: db.feature1Desc,
    feature1Icon: db.feature1Icon,
    feature2Title: db.feature2Title,
    feature2Desc: db.feature2Desc,
    feature2Icon: db.feature2Icon,
    feature3Title: db.feature3Title,
    feature3Desc: db.feature3Desc,
    feature3Icon: db.feature3Icon,
    registerHeading: db.registerHeading,
    registerSubtext: db.registerSubtext,
    footerText: db.footerText,
    primaryColor: db.primaryColor,
    accentColor: db.accentColor,
    kioskTitle: db.kioskTitle,
    kioskWelcomeText: db.kioskWelcomeText,
    kioskWelcomeSubtext: db.kioskWelcomeSubtext,
    ticketHeaderLine1: db.ticketHeaderLine1,
    ticketHeaderLine2: db.ticketHeaderLine2,
    ticketHeaderLine3: db.ticketHeaderLine3,
    publicQueueUrl: db.publicQueueUrl,
  };
}

export async function GET() {
  try {
    const settings = await prisma.loginSettings.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1, title: "OptiQueue", welcomeTitle: "Welcome to OptiQueue" },
    });

    return NextResponse.json(mapDbToSettings(settings));
  } catch (e: any) {
    if (e?.code === "P2022") {
      return NextResponse.json(
        {
          error:
            "Database schema is out of date (missing login_settings columns). Run `pnpm prisma migrate deploy` against this DATABASE_URL.",
        },
        { status: 500 }
      );
    }

    throw e;
  }
}

export async function PUT(req: Request) {
  const session = await getServerSession();
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const update = parseLoginSettingsPayload(body);

    let saved;
    try {
      saved = await prisma.loginSettings.upsert({
        where: { id: 1 },
        update,
        create: { id: 1, ...update },
      });
    } catch (e: any) {
      if (e?.code === "P2022") {
        return NextResponse.json(
          {
            error:
              "Database schema is out of date (missing login_settings columns). Run `pnpm prisma migrate deploy` against this DATABASE_URL.",
          },
          { status: 500 }
        );
      }
      throw e;
    }

    revalidatePath("/");
    revalidatePath("/register");
    revalidatePath("/settings/login");
    revalidatePath("/admin/login-settings");
    revalidatePath("/display");
    revalidatePath("/display/queue");
    revalidatePath("/display/users-ticket");
    revalidatePath("/ticket");

    return NextResponse.json(mapDbToSettings(saved));
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "Invalid input" },
      { status: 400 }
    );
  }
}
