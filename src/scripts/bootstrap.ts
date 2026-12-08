import { captureUtmParams } from '@/lib/attribution';
import { initAnalytics, trackStoreCtaClick, type CtaLocation } from '@/lib/analytics';
import { detectClientPlatform, getAppStoreUrl, getGooglePlayUrl } from '@/lib/storeLinks';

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
