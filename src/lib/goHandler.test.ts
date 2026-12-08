// Tests for the /go/<slug> Vercel function. The test file lives under src/
// rather than next to api/go.ts on purpose: anything inside api/ is deployed as
// a route, and vitest only collects src/**/*.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import handler from "../../api/go.js";
import { LANDING_PAGE_URL } from "./smartlink";

const REQUEST_CONTEXT_SYMBOL = Symbol.for("@vercel/request-context");

type GlobalWithContext = Record<symbol, unknown>;

const globalWithContext = globalThis as unknown as GlobalWithContext;

const ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36";
const INSTAGRAM_IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 26_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) " +
  "Mobile/23G71 Instagram 440.0.0.30.81 (iPhone17,5; iOS 26_6; de_DE; de; IABMV/1) NW/3 Safari/604.1";
const INSTAGRAM_ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 " +
  "Mobile Safari/537.36 Instagram 440.0.0.30.81 Android";

type HandlerArgs = Parameters<typeof handler>;

const makeReq = (slug: string, userAgent = ANDROID_UA): HandlerArgs[0] =>
  ({
    method: "GET",
    query: { slug },
    headers: { "user-agent": userAgent, "accept-language": "de-DE" },
  }) as unknown as HandlerArgs[0];

interface ResHarness {
  res: HandlerArgs[1];
  redirect: ReturnType<typeof vi.fn>;
  send: ReturnType<typeof vi.fn>;
  status: ReturnType<typeof vi.fn>;
  setHeader: ReturnType<typeof vi.fn>;
}

const makeRes = (): ResHarness => {
  const redirect = vi.fn();
  const send = vi.fn();
  const setHeader = vi.fn();
  const status = vi.fn(() => ({ send }));
  const res = { setHeader, redirect, status, send } as unknown as HandlerArgs[1];
  return { res, redirect, send, status, setHeader };
};

const deferred = <T,>(): { promise: Promise<T>; resolve: (value: T) => void } => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe("/go handler", () => {
  beforeEach(() => {
    delete globalWithContext[REQUEST_CONTEXT_SYMBOL];
    vi.stubEnv("SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
    vi.stubEnv("SMARTLINK_HASH_SECRET", "hash-secret");
    vi.stubEnv("POSTHOG_SMARTLINK_KEY", "");
    vi.stubEnv("SMARTLINK_SUPABASE_ENABLED", "true");
  });

  afterEach(() => {
    delete globalWithContext[REQUEST_CONTEXT_SYMBOL];
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("awaits the click insert before redirecting when there is no request context", async () => {
    const pending = deferred<{ ok: boolean; status: number }>();
    const fetchMock = vi.fn(() => pending.promise);
    vi.stubGlobal("fetch", fetchMock);

    const { res, redirect } = makeRes();
    const done = handler(makeReq("ugc-lisa-1"), res);

    await tick();
    // Without a platform waitUntil there is nothing to keep the invocation
    // alive after the response, so the insert must be in flight and awaited.
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(redirect).not.toHaveBeenCalled();

    pending.resolve({ ok: true, status: 201 });
    await done;

    expect(redirect).toHaveBeenCalledTimes(1);
    expect(redirect.mock.calls[0][0]).toBe(302);
    expect(redirect.mock.calls[0][1]).toContain("play.google.com");
  });

  it("defers the insert and redirects immediately when a request context exposes waitUntil", async () => {
    const deferredWork: Array<Promise<unknown>> = [];
    globalWithContext[REQUEST_CONTEXT_SYMBOL] = {
      get: () => ({
        waitUntil: (promise: Promise<unknown>) => {
          deferredWork.push(promise);
        },
      }),
    };
    const pending = deferred<{ ok: boolean; status: number }>();
    const fetchMock = vi.fn(() => pending.promise);
    vi.stubGlobal("fetch", fetchMock);

    const { res, redirect } = makeRes();
    await handler(makeReq("ugc-lisa-1"), res);

    expect(redirect).toHaveBeenCalledTimes(1);
    expect(deferredWork).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    pending.resolve({ ok: true, status: 201 });
    await deferredWork[0];
  });

  it("still redirects when the click insert fails", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("supabase unreachable");
      }),
    );

    const { res, redirect } = makeRes();
    await expect(handler(makeReq("ugc-lisa-1"), res)).resolves.toBeUndefined();

    expect(redirect).toHaveBeenCalledTimes(1);
    expect(redirect.mock.calls[0][0]).toBe(302);
    expect(error).toHaveBeenCalled();
  });

  it("still redirects when the click tracking configuration is missing", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { res, redirect } = makeRes();
    await handler(makeReq("ugc-lisa-1"), res);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(redirect).toHaveBeenCalledTimes(1);
  });

  // Instagram's in-app browser blocked App Store navigations from July 2026
  // until about 2026-11-01, which /go once worked around with an interstitial.
  // Every platform now gets the plain 302.
  describe("in-app browsers", () => {
    beforeEach(() => {
      vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, status: 201 })));
    });

    it("redirects Instagram on iOS straight to the App Store", async () => {
      const { res, redirect, send } = makeRes();
      await handler(makeReq("ugc-lisa-1", INSTAGRAM_IOS_UA), res);

      expect(send).not.toHaveBeenCalled();
      expect(redirect).toHaveBeenCalledTimes(1);
      expect(redirect.mock.calls[0][0]).toBe(302);
      expect(redirect.mock.calls[0][1]).toContain("apps.apple.com");
      expect(redirect.mock.calls[0][1]).toContain("ct=ugc-lisa-1");
    });

    it("redirects Instagram on Android to the Play Store", async () => {
      const { res, redirect } = makeRes();
      await handler(makeReq("ugc-lisa-1", INSTAGRAM_ANDROID_UA), res);

      expect(redirect.mock.calls[0][1]).toContain("play.google.com");
    });
  });

  describe("PostHog smartlink capture", () => {
    beforeEach(() => {
      vi.stubEnv("POSTHOG_SMARTLINK_KEY", "phc_test");
      vi.stubEnv("SMARTLINK_SUPABASE_ENABLED", "false");
    });

    it("keeps the original App Store link and sends only anonymous campaign data", async () => {
      const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => ({ ok: true, status: 200 }));
      vi.stubGlobal("fetch", fetchMock);
      const req = makeReq("meta-ios-reel-v2", INSTAGRAM_IOS_UA);
      req.query.fbclid = "raw-ad-click-id";
      req.headers["x-real-ip"] = "192.0.2.1";
      const { res, redirect } = makeRes();

      await handler(req, res);

      expect(redirect).toHaveBeenCalledWith(
        302,
        "https://apps.apple.com/de/app/id6757768955?pt=128030281&ct=meta-ios-reel-v2&mt=8",
      );
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, options] = fetchMock.mock.calls[0];
      expect(url).toBe("https://eu.i.posthog.com/i/v0/e/");
      expect(options.body).not.toContain("raw-ad-click-id");
      expect(options.body).not.toContain("192.0.2.1");
      expect(options.body).not.toContain("Mozilla");
      const payload = JSON.parse(String(options.body));
      expect(payload.distinct_id).toBe(payload.uuid);
      expect(payload).toMatchObject({
        event: "smartlink_redirect",
        properties: {
          campaign: "meta-ios-reel-v2",
          source: "meta",
          platform: "ios",
          is_test: false,
          $process_person_profile: false,
          $geoip_disable: true,
        },
      });
    });

    it.each(["HEAD", "preview", "crawler"])("does not capture %s requests", async (kind) => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const req = makeReq("meta-ios-reel-v2", INSTAGRAM_IOS_UA);
      // A paid ad ID is not a reason to count a link preview.
      req.query.fbclid = "test-ad-click-id";
      if (kind === "HEAD") req.method = "HEAD";
      if (kind === "preview") req.headers["sec-purpose"] = "prefetch";
      if (kind === "crawler") req.headers["user-agent"] = "facebookexternalhit/1.1";
      const { res, redirect } = makeRes();
      await handler(req, res);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(redirect).toHaveBeenCalledOnce();
    });

    it("keeps the redirect even if PostHog fails", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
      const { res, redirect } = makeRes();
      await expect(handler(makeReq("meta-ios-reel-v2"), res)).resolves.toBeUndefined();
      expect(redirect).toHaveBeenCalledWith(302, expect.stringContaining("play.google.com"));
    });

    it("defers PostHog without waiting for the response and flags QA events", async () => {
      const work: Array<Promise<unknown>> = [];
      globalWithContext[REQUEST_CONTEXT_SYMBOL] = {
        get: () => ({ waitUntil: (promise: Promise<unknown>) => work.push(promise) }),
      };
      const pending = deferred<{ ok: boolean; status: number }>();
      const fetchMock = vi.fn((_url: string, _init: RequestInit) => pending.promise);
      vi.stubGlobal("fetch", fetchMock);
      const { res, redirect } = makeRes();

      await handler(makeReq("qa-posthog-go"), res);

      expect(redirect).toHaveBeenCalledOnce();
      expect(work).toHaveLength(1);
      expect(JSON.parse(String(fetchMock.mock.calls[0][1].body)).properties.is_test).toBe(true);
      pending.resolve({ ok: true, status: 200 });
      await work[0];
    });
  });

  it("redirects unknown slugs to the landing page without recording a click", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { res, redirect } = makeRes();
    await handler(makeReq("not a slug"), res);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith(302, LANDING_PAGE_URL);
  });
});
