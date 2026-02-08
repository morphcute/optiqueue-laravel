import { describe, expect, it } from "vitest";
import { parseLoginSettingsPayload } from "./login-branding-settings";

function makePayload(overrides: Record<string, unknown> = {}) {
  return {
    logoUrl: null,
    kioskBannerUrl: null,
    faviconUrl: null,
    title: "Welcome to OptiQueue",
    welcomeTitle: "Welcome to OptiQueue",
    description: "Sign in to manage queues, counters, and analytics.",
    backgroundUrl: "https://example.com/bg.jpg",
    bannerText: "Smart, real-time queuing for modern schools.",
    loginHeading: "Sign In",
    loginSubtext: "Access your OptiQueue account to manage queues and services",
    feature1Title: "Real-Time Tracking",
    feature1Desc: "Monitor queue positions and wait times instantly.",
    feature1Icon: "clock",
    feature2Title: "Multi-Counter Management",
    feature2Desc: "Coordinate multiple service counters efficiently.",
    feature2Icon: "clipboard",
    feature3Title: "Data & Analytics",
    feature3Desc: "Track peak hours and wait times.",
    feature3Icon: "chart",
    registerHeading: "Student Registration",
    registerSubtext: "Register to access services.",
    footerText: "© 2026 OptiQueue. All rights reserved.",
    primaryColor: "#3b82f6",
    accentColor: "#10b981",
    kioskTitle: "OptiQueue - Optimize Your Flow",
    kioskWelcomeText: "Welcome to the queuing system.",
    kioskWelcomeSubtext: "We are committed to efficient service.",
    ticketHeaderLine1: "MANUEL S. ENVERGA UNIVERSITY",
    ticketHeaderLine2: "FOUNDATION",
    ticketHeaderLine3: "CANDELARIA INC",
    publicQueueUrl: "optiqueue.online/public-queue",
    ...overrides,
  };
}

describe("parseLoginSettingsPayload", () => {
  it("parses and trims valid payload", () => {
    const parsed = parseLoginSettingsPayload(
      makePayload({ title: "  Hello  ", logoUrl: "  https://example.com/logo.png  " })
    );

    expect(parsed.title).toBe("Hello");
    expect(parsed.logoUrl).toBe("https://example.com/logo.png");
  });

  it("allows backgroundUrl as a /path", () => {
    const parsed = parseLoginSettingsPayload(
      makePayload({ backgroundUrl: "/assets/img/banner.png" })
    );
    expect(parsed.backgroundUrl).toBe("/assets/img/banner.png");
  });

  it("rejects invalid hex colors", () => {
    expect(() =>
      parseLoginSettingsPayload(makePayload({ primaryColor: "blue" }))
    ).toThrow();
  });
});
