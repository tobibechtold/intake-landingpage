import type { VercelRequest, VercelResponse } from "@vercel/node";
// Explicit .js extensions: this function is deployed as unbundled ESM, where
// extensionless relative specifiers do not resolve at runtime.
import { frameworkFromQuery, parsePostback, type PostbackRow } from "../src/lib/attributionPostback.js";

// Receives Apple's copies of winning ad-attribution postbacks for the iOS app.
// vercel.json rewrites the two well-known paths here with ?framework=...

const INSERT_TIMEOUT_MS = 5000;

const describeError = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const parseBody = (body: unknown): unknown => {
  if (typeof body !== "string") return body;
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
};

/** Inserts the row; duplicates of an already stored postback are ignored. */
export const storePostback = async (row: PostbackRow): Promise<boolean> => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    console.error("Attribution postback not stored: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing.");
    return false;
  }
  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/ad_attribution_postbacks?on_conflict=framework,postback_id,postback_sequence_index`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          apikey: serviceKey,
          authorization: `Bearer ${serviceKey}`,
          prefer: "resolution=ignore-duplicates,return=minimal",
        },
        body: JSON.stringify(row),
        signal: AbortSignal.timeout(INSERT_TIMEOUT_MS),
      },
    );
    if (!response.ok) {
      const text = await response.text().catch(() => "(unreadable)");
      console.error(`Attribution postback insert failed: ${response.status} ${text.slice(0, 200)}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`Attribution postback insert error: ${describeError(error)}`);
    return false;
  }
};

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader("cache-control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("allow", "POST");
    res.status(405).send("");
    return;
  }

  const framework = frameworkFromQuery(req.query.framework);
  if (!framework) {
    res.status(404).send("");
    return;
  }

  const parsed = parsePostback(framework, parseBody(req.body));
  if (!parsed.ok) {
    console.warn(`Attribution postback rejected (${framework}): ${parsed.reason}`);
    res.status(400).send("");
    return;
  }

  // A failed write answers 500 so the device may deliver it again.
  const stored = await storePostback(parsed.row);
  res.status(stored ? 200 : 500).send("");
}
