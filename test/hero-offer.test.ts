import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { digitsBetween, startHeroOffer } from '../src/scripts/heroOffer';

const END = Date.UTC(2027, 0, 6, 23);
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Mobile/15E148';
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) Mobile';
const COMPUTER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';

let see: () => void;

/** The built bar and headline, both scripts running, with the clock at `now`. */
const open = (now: number, { route = '/', agent = COMPUTER, reducedMotion = false } = {}) => {
  vi.setSystemTime(now);
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }));
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(agent);
  window.IntersectionObserver = class {
    connected = true;
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      see = () => this.connected && callback([{ isIntersecting: true }]);
    }
    observe() {}
    disconnect() { this.connected = false; }
  } as unknown as typeof IntersectionObserver;
  const html = readFileSync(route === '/' ? 'dist/index.html' : `dist${route}/index.html`, 'utf8');
  const template = /<template data-offer[\s\S]*?<\/template>/.exec(html)![0];
  const bar = /<\/template>\s*<script>([\s\S]*?)<\/script>/.exec(html)![1];
  document.body.innerHTML = template + /<h1[\s\S]*?<\/h1>/.exec(html)![0];
  const h1 = document.querySelector('h1')!;
  const built = h1.innerHTML;
  new Function(bar)();
  startHeroOffer();
  const text = (node: Element | null) => node?.textContent!.replace(/\s+/g, ' ').trim();
  return {
    h1, built,
    line: h1.querySelector('[data-hero-price]')!,
    price: () => text(h1.querySelector('.now')),
    shown: () => {
      const copy = h1.querySelector('.show')!.cloneNode(true) as Element;
      copy.querySelectorAll('.was').forEach((old) => old.remove());
      return text(copy);
    },
    old: () => text(h1.querySelector('s')),
    spoken: () => text(h1.querySelector('.sr-only')),
  };
};

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('hero price during the New Year offer', () => {
  it('is built with the regular price only', () => {
    for (const [file, price] of [['dist/index.html', 'Einmal 6,99 €.'], ['dist/en/index.html', 'Pay $9.99 once.']]) {
      const h1 = /<h1[\s\S]*?<\/h1>/.exec(readFileSync(file, 'utf8'))![0];
      expect(h1.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')).toContain(price);
      expect(h1.replace(/<[^>]+>/g, '')).not.toMatch(/3,99|5\.99|4\.99/);
    }
  });

  it('waits until it is seen, rolls once and stays', () => {
    const page = open(END - 86400000);
    vi.advanceTimersByTime(5000);
    expect(page.shown()).toBe('Einmal 6,99 €.');
    see();
    vi.advanceTimersByTime(799);
    expect(page.line.classList.contains('rolling')).toBe(false);
    vi.advanceTimersByTime(1);
    expect(page.line.classList.contains('rolling')).toBe(true);
    expect([...page.h1.querySelectorAll('.strip')].map((strip) => strip.textContent)).toEqual(['6543', '98765432109', '98765432109']);
    vi.advanceTimersByTime(1300);
    expect(page.line.className).not.toContain('rolling');
    expect(page.shown()).toBe('Einmal 3,99 €.');
    expect(page.old()).toBe('6,99 €');
    see();
    vi.advanceTimersByTime(5000);
    expect(page.shown()).toBe('Einmal 3,99 €.');
  });

  it.each([
    [IPHONE, 'Pay $5.99 once.', 'Pay $5.99 once instead of $9.99.'],
    [ANDROID, 'Pay $4.99 once.', 'Pay $4.99 once instead of $9.99.'],
    [COMPUTER, 'Pay from $4.99 once.', 'Pay from $4.99 once instead of $9.99.'],
  ])('names the price of the store: %s', (agent, shown, spoken) => {
    const page = open(END - 86400000, { route: '/en', agent, reducedMotion: true });
    expect(page.shown()).toBe(shown);
    expect(page.spoken()).toBe(spoken);
  });

  it('shows the end state at once with reduced motion', () => {
    const page = open(END - 86400000, { reducedMotion: true });
    expect(page.price()).toBe('3,99 €');
    expect(page.line.classList.contains('done')).toBe(true);
  });

  it('gives screen readers one sentence from the start', () => {
    const page = open(END - 86400000);
    expect(page.spoken()).toBe('Einmal 3,99 € statt 6,99 €.');
    expect(page.h1.querySelector('.show')!.getAttribute('aria-hidden')).toBe('true');
  });

  it.each([['before it is seen', 2000, false], ['while the digits roll', 1300, true], ['after them', 20000, true]])(
    'is the built headline again when the offer ends %s', (_, left, seen) => {
      const page = open(END - left);
      if (seen) see();
      vi.advanceTimersByTime(left - 1);
      expect(page.h1.innerHTML).not.toBe(page.built);
      vi.advanceTimersByTime(1);
      expect(document.querySelector('[data-offer-bar]')).toBeNull();
      vi.advanceTimersByTime(5000);
      expect(page.h1.querySelector('.show')).toBeNull();
      expect(page.h1.textContent).toMatch(/Einmal 6,99\s€\./);
      expect(vi.getTimerCount()).toBe(0);
    });

  it('changes nothing once the offer is over', () => {
    const page = open(END);
    expect(page.h1.innerHTML).toBe(page.built);
  });

  it('counts down to the new digit, or once around to the same', () => {
    expect(digitsBetween(6, 3)).toEqual([6, 5, 4, 3]);
    expect(digitsBetween(9, 9)).toHaveLength(11);
  });
});
