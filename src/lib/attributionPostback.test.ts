// Tests for the attribution postback parser and the /api/attribution-postback
// function. The handler test lives under src/ because anything inside api/ is
// deployed as a route and vitest only collects src/**/*.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import handler from "../../api/attribution-postback.js";
import { decodeJwsPayload, INTAKE_APP_STORE_ID, parsePostback } from "./attributionPostback";

const skanV4 = {
  version: "4.0",
  "ad-network-id": "v9wttpbfk9.skadnetwork",
  "source-identifier": "5239",
  "app-id": INTAKE_APP_STORE_ID,
  "transaction-id": "6aafb7a5-0170-41b5-bbe4-fe71dedf1e30",
  redownload: false,
  "source-app-id": 389801252,
  "fidelity-type": 1,
  "did-win": true,
  "coarse-conversion-value": "low",
  "postback-sequence-index": 0,
  "attribution-signature": "MEUCIQ...",
};

const base64url = (value: object): string => Buffer.from(JSON.stringify(value)).toString("base64url");

const aakJws = (claims: object): string => `${base64url({ alg: "ES256" })}.${base64url(claims)}.c2ln`;

const aakClaims = {
  "postback-identifier": "85546EB7-FD39-44BC-8990-C98A4AC36A49",
  "publisher-item-identifier": 389801252,
  "ad-network-identifier": "v9wttpbfk9.adattributionkit",
  "did-win": true,
  "postback-sequence-index": 1,
  "conversion-type": "download",
  "source-identifier": "1234",
  "advertised-item-identifier": INTAKE_APP_STORE_ID,
};

describe("parsePostback", () => {
  it("maps a SKAdNetwork 4 postback", () => {
    const result = parsePostback("skadnetwork", skanV4);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.row).toMatchObject({
      framework: "skadnetwork",
      postback_id: "6aafb7a5-0170-41b5-bbe4-fe71dedf1e30",
      postback_sequence_index: 0,
      ad_network_id: "v9wttpbfk9.skadnetwork",
      source_identifier: "5239",
      source_app_id: 389801252,
      did_win: true,
      redownload: false,
      fidelity_type: 1,
      coarse_conversion_value: "low",
      conversion_value: null,
    });
    expect(result.row.payload).toEqual(skanV4);
  });

  it("uses campaign-id as the source of a version 3 postback", () => {
    const { "source-identifier": _ignored, ...rest } = skanV4;
    const result = parsePostback("skadnetwork", { ...rest, version: "3.0", "campaign-id": 42 });
    expect(result.ok && result.row.source_identifier).toBe("42");
  });

  it("rejects postbacks for another app", () => {
    expect(parsePostback("skadnetwork", { ...skanV4, "app-id": 1 })).toEqual({
      ok: false,
      reason: "app-id is not Intake",
    });
    const foreign = { "jws-string": aakJws({ ...aakClaims, "advertised-item-identifier": 1 }) };
    expect(parsePostback("adattributionkit", foreign).ok).toBe(false);
  });

  it("rejects bodies without a postback id", () => {
    const { "transaction-id": _ignored, ...rest } = skanV4;
    expect(parsePostback("skadnetwork", rest).ok).toBe(false);
    expect(parsePostback("skadnetwork", "not json").ok).toBe(false);
  });

  it("maps an AdAttributionKit postback from its JWS claims", () => {
    const body = {
      "jws-string": aakJws(aakClaims),
      "conversion-value": 24,
      "ad-interaction-type": "click",
      "country-code": "DE",
    };
    const result = parsePostback("adattributionkit", body);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.row).toMatchObject({
      framework: "adattributionkit",
      postback_id: "85546EB7-FD39-44BC-8990-C98A4AC36A49",
      postback_sequence_index: 1,
      ad_network_id: "v9wttpbfk9.adattributionkit",
      source_identifier: "1234",
      source_app_id: 389801252,
      conversion_type: "download",
      did_win: true,
      conversion_value: 24,
      country_code: "DE",
    });
    expect(result.row.payload["jws-payload"]).toEqual(aakClaims);
  });

  it("returns null for an unreadable JWS", () => {
    expect(decodeJwsPayload("nope")).toBeNull();
    expect(decodeJwsPayload("a.%%%.c")).toBeNull();
  });
});

type HandlerArgs = Parameters<typeof handler>;

const makeReq = (method: string, framework: string, body: unknown): HandlerArgs[0] =>
  ({ method, query: { framework }, headers: {}, body }) as unknown as HandlerArgs[0];

const makeRes = () => {
  const send = vi.fn();
  const status = vi.fn(() => ({ send }));
  const setHeader = vi.fn();
  return { res: { status, setHeader, send } as unknown as HandlerArgs[1], status };
};

describe("/api/attribution-postback", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("stores a valid postback, ignoring duplicates", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
    const { res, status } = makeRes();

    await handler(makeReq("POST", "skadnetwork", skanV4), res);

    expect(status).toHaveBeenCalledWith(200);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      "https://example.supabase.co/rest/v1/ad_attribution_postbacks?on_conflict=framework,postback_id,postback_sequence_index",
    );
    expect(init.headers.prefer).toBe("resolution=ignore-duplicates,return=minimal");
    expect(JSON.parse(init.body).postback_id).toBe(skanV4["transaction-id"]);
  });

  it("accepts a body that arrives as a string", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
    const { res, status } = makeRes();
    await handler(makeReq("POST", "skadnetwork", JSON.stringify(skanV4)), res);
    expect(status).toHaveBeenCalledWith(200);
  });

  it("answers 500 when the insert fails, so the device can retry", async () => {
    fetchMock.mockResolvedValue(new Response("boom", { status: 503 }));
    const { res, status } = makeRes();
    await handler(makeReq("POST", "skadnetwork", skanV4), res);
    expect(status).toHaveBeenCalledWith(500);
  });

  it("rejects foreign or malformed postbacks without writing", async () => {
    const { res, status } = makeRes();
    await handler(makeReq("POST", "skadnetwork", { ...skanV4, "app-id": 1 }), res);
    expect(status).toHaveBeenCalledWith(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("only takes POST on a known framework", async () => {
    const get = makeRes();
    await handler(makeReq("GET", "skadnetwork", undefined), get.res);
    expect(get.status).toHaveBeenCalledWith(405);

    const unknown = makeRes();
    await handler(makeReq("POST", "other", skanV4), unknown.res);
    expect(unknown.status).toHaveBeenCalledWith(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
