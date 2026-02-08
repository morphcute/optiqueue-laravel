import type { LoginSettings } from "../types/login-settings";

export function isValidHexColor(value: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value);
}

function ensureString(value: unknown, field: string, maxLen: number): string {
  if (typeof value !== "string") {
    throw new Error(`${field} must be a string`);
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new Error(`${field} is required`);
  }
  if (trimmed.length > maxLen) {
    throw new Error(`${field} is too long`);
  }
  return trimmed;
}

function ensureOptionalString(
  value: unknown,
  field: string,
  maxLen: number
): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") {
    throw new Error(`${field} must be a string`);
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length > maxLen) {
    throw new Error(`${field} is too long`);
  }
  return trimmed;
}

function ensureUrlOrPath(value: string, field: string): string {
  if (value.startsWith("/")) return value;
  try {
    new URL(value);
    return value;
  } catch {
    throw new Error(`${field} must be a valid URL or a /path`);
  }
}

export function parseLoginSettingsPayload(body: unknown): LoginSettings {
  if (typeof body !== "object" || body === null) {
    throw new Error("Body must be an object");
  }

  const b = body as Record<string, unknown>;

  const title = ensureString(b["title"], "title", 120);
  const welcomeTitleRaw = ensureOptionalString(b["welcomeTitle"], "welcomeTitle", 140);

  const parsed: LoginSettings = {
    logoUrl: ensureOptionalString(b["logoUrl"], "logoUrl", 2048),
    kioskBannerUrl: ensureOptionalString(b["kioskBannerUrl"], "kioskBannerUrl", 2048),
    faviconUrl: ensureOptionalString(b["faviconUrl"], "faviconUrl", 2048),
    title,
    welcomeTitle: welcomeTitleRaw ?? `Welcome to ${title}`,
    description: ensureString(b["description"], "description", 280),
    backgroundUrl: ensureUrlOrPath(
      ensureString(b["backgroundUrl"], "backgroundUrl", 2048),
      "backgroundUrl"
    ),
    bannerText: ensureString(b["bannerText"], "bannerText", 180),
    loginHeading: ensureString(b["loginHeading"], "loginHeading", 80),
    loginSubtext: ensureString(b["loginSubtext"], "loginSubtext", 180),
    feature1Title: ensureString(b["feature1Title"], "feature1Title", 80),
    feature1Desc: ensureString(b["feature1Desc"], "feature1Desc", 180),
    feature1Icon: ensureString(b["feature1Icon"], "feature1Icon", 40),
    feature2Title: ensureString(b["feature2Title"], "feature2Title", 80),
    feature2Desc: ensureString(b["feature2Desc"], "feature2Desc", 180),
    feature2Icon: ensureString(b["feature2Icon"], "feature2Icon", 40),
    feature3Title: ensureString(b["feature3Title"], "feature3Title", 80),
    feature3Desc: ensureString(b["feature3Desc"], "feature3Desc", 180),
    feature3Icon: ensureString(b["feature3Icon"], "feature3Icon", 40),
    registerHeading: ensureString(b["registerHeading"], "registerHeading", 80),
    registerSubtext: ensureString(b["registerSubtext"], "registerSubtext", 180),
    footerText: ensureString(b["footerText"], "footerText", 180),
    primaryColor: ensureString(b["primaryColor"], "primaryColor", 16),
    accentColor: ensureString(b["accentColor"], "accentColor", 16),
    kioskTitle: ensureString(b["kioskTitle"], "kioskTitle", 120),
    kioskWelcomeText: ensureString(b["kioskWelcomeText"], "kioskWelcomeText", 240),
    kioskWelcomeSubtext: ensureString(b["kioskWelcomeSubtext"], "kioskWelcomeSubtext", 240),
    ticketHeaderLine1: ensureString(b["ticketHeaderLine1"], "ticketHeaderLine1", 80),
    ticketHeaderLine2: ensureString(b["ticketHeaderLine2"], "ticketHeaderLine2", 80),
    ticketHeaderLine3: ensureString(b["ticketHeaderLine3"], "ticketHeaderLine3", 80),
    publicQueueUrl: ensureString(b["publicQueueUrl"], "publicQueueUrl", 2048),
  };

  if (!isValidHexColor(parsed.primaryColor)) {
    throw new Error("primaryColor must be a valid hex color");
  }

  if (!isValidHexColor(parsed.accentColor)) {
    throw new Error("accentColor must be a valid hex color");
  }

  return parsed;
}
