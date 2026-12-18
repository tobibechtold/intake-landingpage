import { analytics } from '@heycatch/sdk';
import { captureUtmParams } from '@/lib/attribution';
import { initAnalytics, trackStoreCtaClick, type CtaLocation } from '@/lib/analytics';
import { detectClientPlatform, getAppStoreUrl, getGooglePlayUrl } from '@/lib/storeLinks';

// HeyCatch has to stay a static import with init at module scope: it forwards
// short-link paths and queues nothing before init. The key is publishable.
analytics.init({
  projectKey: 'hck_pk_8gGt7pa3qrDbA0XyuQ0dPhogdPTcZ3uq',
  site: 'landing',
  install: { framework: 'astro', frameworkVersion: '7', agent: 'claude-code' },
  // Every navigation is a full page load, which can drop a pending batch.
  requestBatching: false,
  // No persistent identifiers, like PostHog in lib/analytics.ts: the site has no consent banner.
  persistence: 'memory',
  // Do not store IP addresses or a location derived from them.
  collectIp: false,
});

// Every page shares this bootstrap through BaseLayout. Resolve attribution
// before upgrading any link, including the user-agent-dependent navbar CTA.
const attribution = captureUtmParams(window.location.search);
const platform = detectClientPlatform(navigator.userAgent);

if (platform !== 'unknown') {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-download-link]')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.dataset.storeCta = platform;
  }
}

// The initial static HTML keeps working without JS. Upgrade real hrefs here so
// opening in a new tab, long-pressing or copying the link also uses the campaign.
for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-store-cta]')) {
  const lang = (link.dataset.lang ?? document.documentElement.lang) === 'en' ? 'en' : 'de';
  if (link.dataset.storeCta === 'ios') {
    link.href = getAppStoreUrl(lang, attribution);
  } else if (link.dataset.storeCta === 'android') {
    link.href = getGooglePlayUrl(attribution);
  }
}

initAnalytics();

document.addEventListener(
  'click',
  (event) => {
    const target = event.target instanceof Element ? event.target.closest('a[data-store-cta]') : null;
    if (!target) return;

    const platform = target.getAttribute('data-store-cta');
    if (platform !== 'ios' && platform !== 'android') return;

    const location = (target.getAttribute('data-cta-location') ?? 'cta') as CtaLocation;
    trackStoreCtaClick(platform, location, attribution);
  },
  { capture: true },
);
