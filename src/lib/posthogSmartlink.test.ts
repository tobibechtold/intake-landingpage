import { afterEach, describe, expect, it, vi } from "vitest";
import { recordPostHogSmartlinkClick } from "./posthogSmartlink";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("smartlink click IDs", () => {
  it("uses the same opaque event and distinct ID for retries of one ad click on the same UTC day", async () => {
    vi.stubEnv("POSTHOG_SMARTLINK_KEY", "phc_test");
    const mock = vi.fn(async (_url: string, _init: RequestInit) => ({ ok: true }));
    vi.stubGlobal("fetch", mock);
    const input = {
      slug: "meta-test",
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
      query: { fbclid: "test-click" },
      now: new Date("2026-12-08T10:00:00Z"),
      secret: "test-secret",
    };

    await recordPostHogSmartlinkClick(input, "ios", "GET");
    await recordPostHogSmartlinkClick({ ...input, now: new Date("2026-12-08T10:01:00Z") }, "ios", "GET");
    await recordPostHogSmartlinkClick({ ...input, query: { fbclid: "other-click" } }, "ios", "GET");
    await recordPostHogSmartlinkClick({ ...input, now: new Date("2026-12-09T00:01:00Z") }, "ios", "GET");
    await recordPostHogSmartlinkClick({ ...input, slug: "meta-other" }, "ios", "GET");
    await recordPostHogSmartlinkClick({ ...input, query: {} }, "ios", "GET");
    await recordPostHogSmartlinkClick({ ...input, query: {} }, "ios", "GET");

    const ids = mock.mock.calls.map(([, options]) => {
      const payload = JSON.parse(String(options.body));
      expect(payload.distinct_id).toBe(payload.uuid);
      return payload.uuid;
    });
    expect(ids[0]).toBe(ids[1]);
    expect(new Set(ids).size).toBe(6);
  });
});
