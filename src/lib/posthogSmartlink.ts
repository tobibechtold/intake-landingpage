import { createHmac, randomUUID } from "node:crypto";
import { sourceFromSlug } from "./attribution.js";
import { isBotOrPrefetch } from "./botDetection.js";
import { extractClickId, type ClickInput } from "./clickTracking.js";
import type { ClientPlatform } from "./storeLinks.js";

const CAPTURE_URL = "https://eu.i.posthog.com/i/v0/e/";
const CAPTURE_TIMEOUT_MS = 800;
const EVENT = "smartlink_redirect";

type PostHogClickInput = Pick<ClickInput, "slug" | "userAgent" | "prefetch" | "query" | "now" | "secret">;

const makeEventId = (input: PostHogClickInput): string => {
  const clickId = extractClickId(input.query ?? {});
  if (!input.secret || !clickId) return randomUUID();

  // PostHog eventually deduplicates matching UUIDs, distinct IDs, events and
  // UTC days. Never send the raw ad ID or reuse an ID across different clicks.
  const hash = createHmac("sha256", input.secret)
    .update(JSON.stringify([EVENT, input.now.toISOString().slice(0, 10), input.slug, clickId]))
    .digest();
  hash[6] = (hash[6] & 0x0f) | 0x40;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

export const recordPostHogSmartlinkClick = async (
  input: PostHogClickInput,
  platform: ClientPlatform,
  method: string | undefined,
): Promise<void> => {
  const key = process.env.POSTHOG_SMARTLINK_KEY?.trim();
  if (!key || method !== "GET" || isBotOrPrefetch(input.userAgent, input.prefetch)) return;

  try {
    const id = makeEventId(input);
    const response = await fetch(CAPTURE_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(CAPTURE_TIMEOUT_MS),
      body: JSON.stringify({
        api_key: key,
        event: EVENT,
        uuid: id,
        distinct_id: id,
        timestamp: input.now.toISOString(),
        properties: {
          campaign: input.slug,
          source: sourceFromSlug(input.slug),
          platform,
          is_test: input.slug.startsWith("qa-"),
          $process_person_profile: false,
          $geoip_disable: true,
        },
      }),
    });
    if (!response.ok) console.error(`PostHog smartlink capture failed: HTTP ${response.status}`);
  } catch {
    // Don't log a payload, project token, URL query or visitor metadata.
    console.error("PostHog smartlink capture failed");
  }
};
