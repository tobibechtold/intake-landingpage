// Parses the copies of Apple's winning ad-attribution postbacks that iOS sends
// for the Intake app (its Info.plist names getintake.de as the report
// endpoint). Two shapes arrive:
//
// - SKAdNetwork, at /.well-known/skadnetwork/report-attribution/: a flat JSON
//   object with kebab-case keys (transaction-id, ad-network-id, ...).
// - AdAttributionKit, at /.well-known/appattribution/report-attribution/:
//   { "jws-string", "conversion-value"?, "coarse-conversion-value"?,
//     "ad-interaction-type", "country-code"? }, where the signed fields live in
//   the JWS payload.
//
// The signature is not verified here; the full body is stored so it can be.
// Postbacks for any other app are rejected so the table only holds ours.

export const INTAKE_APP_STORE_ID = 6757768955;

export type AttributionFramework = "skadnetwork" | "adattributionkit";

export interface PostbackRow {
  framework: AttributionFramework;
  postback_id: string;
  postback_sequence_index: number;
  ad_network_id: string | null;
  source_identifier: string | null;
  source_app_id: number | null;
  source_domain: string | null;
  conversion_type: string | null;
  did_win: boolean | null;
  redownload: boolean | null;
  fidelity_type: number | null;
  conversion_value: number | null;
  coarse_conversion_value: string | null;
  country_code: string | null;
  payload: Record<string, unknown>;
}

export type ParseResult = { ok: true; row: PostbackRow } | { ok: false; reason: string };

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const str = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

const int = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isInteger(value)) return value;
  if (typeof value === "string" && /^-?\d+$/.test(value)) return Number(value);
  return null;
};

const bool = (value: unknown): boolean | null => (typeof value === "boolean" ? value : null);

/** Decodes the payload segment of a compact JWS without verifying it. */
export const decodeJwsPayload = (jws: string): Json | null => {
  const parts = jws.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const json = Buffer.from(parts[1], "base64url").toString("utf8");
    const parsed: unknown = JSON.parse(json);
    return isObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const parseSkAdNetwork = (body: Json): ParseResult => {
  if (int(body["app-id"]) !== INTAKE_APP_STORE_ID) {
    return { ok: false, reason: "app-id is not Intake" };
  }
  const postbackId = str(body["transaction-id"]);
  if (!postbackId) return { ok: false, reason: "missing transaction-id" };

  // Version 4 uses source-identifier; versions 1-3 a numeric campaign-id.
  const sourceIdentifier = str(body["source-identifier"]) ?? int(body["campaign-id"])?.toString() ?? null;

  return {
    ok: true,
    row: {
      framework: "skadnetwork",
      postback_id: postbackId,
      postback_sequence_index: int(body["postback-sequence-index"]) ?? 0,
      ad_network_id: str(body["ad-network-id"]),
      source_identifier: sourceIdentifier,
      source_app_id: int(body["source-app-id"]),
      source_domain: str(body["source-domain"]),
      conversion_type: null,
      did_win: bool(body["did-win"]),
      redownload: bool(body["redownload"]),
      fidelity_type: int(body["fidelity-type"]),
      conversion_value: int(body["conversion-value"]),
      coarse_conversion_value: str(body["coarse-conversion-value"]),
      country_code: str(body["country-code"]),
      payload: body,
    },
  };
};

const parseAdAttributionKit = (body: Json): ParseResult => {
  const jws = str(body["jws-string"]);
  if (!jws) return { ok: false, reason: "missing jws-string" };
  const signed = decodeJwsPayload(jws);
  if (!signed) return { ok: false, reason: "unreadable jws-string" };

  if (int(signed["advertised-item-identifier"]) !== INTAKE_APP_STORE_ID) {
    return { ok: false, reason: "advertised-item-identifier is not Intake" };
  }
  const postbackId = str(signed["postback-identifier"]);
  if (!postbackId) return { ok: false, reason: "missing postback-identifier" };

  return {
    ok: true,
    row: {
      framework: "adattributionkit",
      postback_id: postbackId,
      postback_sequence_index: int(signed["postback-sequence-index"]) ?? 0,
      ad_network_id: str(signed["ad-network-identifier"]),
      source_identifier: str(signed["source-identifier"]),
      source_app_id: int(signed["publisher-item-identifier"]),
      source_domain: null,
      conversion_type: str(signed["conversion-type"]),
      did_win: bool(signed["did-win"]),
      redownload: null,
      fidelity_type: null,
      conversion_value: int(body["conversion-value"]),
      coarse_conversion_value: str(body["coarse-conversion-value"]),
      country_code: str(body["country-code"]),
      // Keep the decoded claims next to the raw body for querying.
      payload: { ...body, "jws-payload": signed },
    },
  };
};

export const parsePostback = (framework: AttributionFramework, body: unknown): ParseResult => {
  if (!isObject(body)) return { ok: false, reason: "body is not a JSON object" };
  return framework === "skadnetwork" ? parseSkAdNetwork(body) : parseAdAttributionKit(body);
};

export const frameworkFromQuery = (value: unknown): AttributionFramework | null =>
  value === "skadnetwork" || value === "adattributionkit" ? value : null;
