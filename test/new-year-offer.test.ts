// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OFFER } from '../src/lib/appFacts';

const fileFor = (route: string) => (route === '/' ? 'dist/index.html' : `dist${route}/index.html`);
const END = Date.UTC(2027, 0, 6, 23);
const SECOND = 1000, MINUTE = 60 * SECOND, HOUR = 60 * MINUTE, DAY = 24 * HOUR;

/** The built bar with the browser's clock at `now`. */
const open = (now: number, { route = '/', reducedMotion = false } = {}) => {
  vi.setSystemTime(now);
  const html = readFileSync(fileFor(route), 'utf8');
  const start = html.indexOf('<template data-offer');
  const part = html.slice(start, html.indexOf('</header>', start) + 9);
  const script = /<\/template>\s*<script>([\s\S]*?)<\/script>/.exec(part)![1];
  const { document, Event } = new JSDOM(`<body>${part}</body>`).window;
  new Function('document', 'matchMedia', 'Event', script)(document, () => ({ matches: reducedMotion }), Event);
  const bar = () => document.querySelector('[data-offer-bar]');
  return {
    bar,
    digits: () => [...bar()!.querySelectorAll('[data-offer-timer] b')].map((b) => b.textContent),
    text: () => bar()!.textContent!.replace(/\s+/g, ' ').trim(),
  };
};

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('New Year offer', () => {
  it('ends at one moment, midnight in Berlin', () => {
    expect(Date.parse(OFFER.end)).toBe(END);
  });

  it('counts down while it is running', () => {
    const page = open(END - (6 * DAY + 21 * HOUR + 4 * MINUTE + 12 * SECOND));
    expect(page.digits()).toEqual(['6', '21', '04', '12']);
    vi.advanceTimersByTime(13 * SECOND);
    expect(page.digits()).toEqual(['6', '21', '03', '59']);
  });

  it('goes away by itself at the end of the last minute', () => {
    const page = open(END - 2.5 * SECOND);
    expect(page.digits()).toEqual(['0', '00', '00', '03']);
    vi.advanceTimersByTime(2 * SECOND);
    expect(page.digits()).toEqual(['0', '00', '00', '01']);
    vi.advanceTimersByTime(499);
    expect(page.bar()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(page.bar()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([0, 1, 30 * DAY])('is never there %i ms after the end', (after) => {
    expect(open(END + after).bar()).toBeNull();
  });

  it('counts in minutes with reduced motion', () => {
    const page = open(END - 90 * SECOND, { reducedMotion: true });
    expect(page.digits()).toEqual(['0', '00', '02', '00']);
    vi.advanceTimersByTime(29 * SECOND);
    expect(page.digits()[2]).toBe('02');
    vi.advanceTimersByTime(1 * SECOND);
    expect(page.digits()[2]).toBe('01');
    vi.advanceTimersByTime(60 * SECOND);
    expect(page.bar()).toBeNull();
  });

  it('says the offer in both languages', () => {
    expect(open(END - DAY).text()).toContain('Neujahrsangebot bis 6. Januar: Intake für 3,99 € statt 6,99 €.');
    expect(open(END - DAY, { route: '/en' }).text()).toContain(
      'New Year offer until January 6: Intake for $5.99 on iPhone and $4.99 on Android, instead of $9.99.',
    );
  });

  it('tells screen readers the end once, and hides the running time from them', () => {
    const bar = open(END - DAY).bar()!;
    expect(bar.getAttribute('aria-label')).toBe('Neujahrsangebot');
    expect(bar.querySelector('[data-offer-timer]')!.getAttribute('aria-hidden')).toBe('true');
    expect(bar.querySelector('.sr-only')!.textContent).toContain('7. Januar 2027 um 0:00 Uhr');
    expect(bar.querySelector('[aria-live], [role="timer"]')).toBeNull();
    expect(bar.querySelector('a')!.textContent!.trim()).toBe('Zum Angebot: Intake laden');
  });

  it('uses the download link logic with a name of its own', () => {
    const link = open(END - DAY).bar()!.querySelector('a')!;
    expect(link.hasAttribute('data-download-link')).toBe(true);
    expect(link.getAttribute('data-cta-location')).toBe('new-year-offer');
    expect(link.getAttribute('href')).toBe('/#hero');
  });

  it('is on the landing pages and nowhere else, and waits in a template', () => {
    const pages = readdirSync('dist', { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.html'));
    const withOffer = pages.filter((file) => readFileSync(`dist/${file}`, 'utf8').includes('<template data-offer'));
    const landing = /^(en\/)?(index|(funktionen|features|intake-ai|kalorien-tracker-ohne-konto|kalorienzaehler-ohne-abo|calorie-tracker-no-account|calorie-counter-no-subscription|(vergleiche|comparisons)(\/[^/]+)?)\/index)\.html$/;
    expect(withOffer.sort()).toEqual(pages.filter((file) => landing.test(file)).sort());
    expect(withOffer.length).toBeGreaterThan(10);
    for (const file of withOffer) {
      const outside = readFileSync(`dist/${file}`, 'utf8').replace(/<template data-offer[\s\S]*?<\/template>/, '');
      expect(outside).not.toMatch(/Neujahrsangebot|New Year offer/);
    }
  });
});
