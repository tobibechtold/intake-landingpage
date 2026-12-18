import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { captureUtmParams } from '@/lib/attribution';

const { trackStoreCtaClick } = vi.hoisted(() => ({ trackStoreCtaClick: vi.fn() }));

vi.mock('@heycatch/sdk', () => ({ analytics: { init: vi.fn() } }));

vi.mock('@/lib/analytics', () => ({
  initAnalytics: vi.fn(),
  trackStoreCtaClick,
}));

const query = 'utm_source=instagram&utm_medium=bio&utm_campaign=instagram-bio';
const ios = 'https://apps.apple.com/de/app/id6757768955?pt=128030281&ct=website&mt=8';
const android = 'https://play.google.com/store/apps/details?id=de.bechtoldit.intake&referrer=utm_campaign%3Dwebsite';
const getLink = (id: string) => document.querySelector<HTMLAnchorElement>(`#${id}`)!;
const campaign = (link: HTMLAnchorElement) => new URL(link.href).searchParams.get('ct');
const referrer = (link: HTMLAnchorElement) =>
  new URLSearchParams(new URL(link.href).searchParams.get('referrer') ?? '');

describe('landing page store CTA attribution', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(document, 'addEventListener');
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('desktop browser');
    trackStoreCtaClick.mockClear();
    window.sessionStorage.clear();
    document.documentElement.lang = 'de';
    window.history.replaceState(null, '', '/');
    document.body.innerHTML = `
      <a id="ios" href="${ios}" target="_blank" data-store-cta="ios" data-cta-location="hero"><span>App Store</span></a>
      <a id="android" href="${android}" target="_blank" data-store-cta="android" data-cta-location="footer">Google Play</a>
      <a id="nav" href="/#hero" data-download-link data-lang="en" data-cta-location="navbar">Download</a>
      <a id="other" href="/">Home</a>
    `;
  });

  afterEach(() => {
    for (const [type, listener, options] of vi.mocked(document.addEventListener).mock.calls) {
      if (type === 'click') document.removeEventListener(type, listener, options);
    }
    vi.restoreAllMocks();
  });

  it('updates both store badges before interaction and leaves desktop nav and unrelated links alone', async () => {
    window.history.replaceState(null, '', `/?${query}`);
    await import('./bootstrap');

    expect(campaign(getLink('ios'))).toBe('instagram-bio');
    expect(Object.fromEntries(referrer(getLink('android')))).toEqual({
      utm_source: 'instagram', utm_medium: 'bio', utm_campaign: 'instagram-bio',
    });
    expect(getLink('nav').getAttribute('href')).toBe('/#hero');
    expect(getLink('other').getAttribute('href')).toBe('/');
  });

  it('uses the stored campaign on another page without UTMs', async () => {
    captureUtmParams(`?${query}`);
    document.documentElement.lang = 'en';
    window.history.replaceState(null, '', '/en/features');
    await import('./bootstrap');

    expect(getLink('ios').pathname).toBe('/us/app/id6757768955');
    expect(campaign(getLink('ios'))).toBe('instagram-bio');
    expect(referrer(getLink('android')).get('utm_campaign')).toBe('instagram-bio');
  });

  it.each([
    ['Mozilla/5.0 (iPhone)', 'apps.apple.com', 'ios'],
    ['Mozilla/5.0 (Linux; Android 15)', 'play.google.com', 'android'],
  ])('upgrades the mobile navbar with current attribution for %s', async (ua, host, platform) => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
    window.history.replaceState(null, '', `/?${query}`);
    await import('./bootstrap');

    const nav = getLink('nav');
    expect(nav.hostname).toBe(host);
    expect(nav.dataset.storeCta).toBe(platform);
    expect(nav.target).toBe('_blank');
    if (platform === 'ios') {
      expect(nav.pathname).toBe('/us/app/id6757768955');
      expect(campaign(nav)).toBe('instagram-bio');
    } else {
      expect(referrer(nav).get('utm_medium')).toBe('bio');
      expect(referrer(nav).get('utm_campaign')).toBe('instagram-bio');
    }
  });

  it('uses current UTMs for links and analytics even with blocked storage', async () => {
    window.history.replaceState(null, '', `/?${query}`);
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('Storage blocked', 'SecurityError');
    });
    await import('./bootstrap');

    expect(campaign(getLink('ios'))).toBe('instagram-bio');
    const child = getLink('ios').querySelector('span')!;
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
    child.dispatchEvent(event);
    expect(trackStoreCtaClick).toHaveBeenCalledOnce();
    expect(trackStoreCtaClick).toHaveBeenCalledWith('ios', 'hero', {
      source: 'instagram', medium: 'bio', campaign: 'instagram-bio',
    });
    expect(event.defaultPrevented).toBe(false);
  });

  it('keeps the website fallback for untagged traffic', async () => {
    await import('./bootstrap');
    expect(campaign(getLink('ios'))).toBe('website');
    expect(referrer(getLink('android')).get('utm_campaign')).toBe('website');
  });
});
