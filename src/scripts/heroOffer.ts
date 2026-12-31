import { detectClientPlatform, type ClientPlatform } from '@/lib/storeLinks';

/** One per platform, in data-offer on the hero's price line. Written by Hero.astro. */
export interface HeroOffer {
  before: string;
  /** Only where the stores differ and the device doesn't tell which one it is. */
  from: string;
  price: string;
  after: string;
  /** What a screen reader gets instead of the moving digits. */
  spoken: string;
}

const PAUSE = 800;
const ROLL = 900;
const STAGGER = 80;

const element = (tag: string, className: string, text = '') => {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
};

/** From the old digit down to the new one, or once around if it stays the same. */
export const digitsBetween = (from: number, to: number): number[] =>
  Array.from({ length: ((from - to + 10) % 10 || 10) + 1 }, (_, i) => (from - i + 10) % 10);

/**
 * The gradient can't run through moving digits (background-clip: text loses transformed children),
 * so for the second it takes every character gets the gradient's colour at its place.
 */
const paint = (line: HTMLElement, characters: HTMLElement[]) => {
  const box = line.getBoundingClientRect();
  const length = box.width * 0.966 + box.height * 0.259; // of a gradient at 105deg
  for (const character of characters) {
    const { left, width } = character.getBoundingClientRect();
    const at = ((left + width / 2 - box.left - box.width / 2) * 0.966) / (length || 1) + 0.5;
    character.style.color = `color-mix(in srgb, var(--to) calc(100% * min(1, ${at.toFixed(3)} / var(--stop))), var(--from))`;
  }
};

/**
 * The hero's price goes from the regular one to the offer's, once, while the offer bar is there.
 * The bar owns the clock: no bar, no offer, and when it leaves the headline is the built one again.
 */
export const startHeroOffer = () => {
  const line = document.querySelector<HTMLElement>('[data-hero-price]');
  if (!line || !document.querySelector('[data-offer-bar]')) return;

  const offers = JSON.parse(line.dataset.offer!) as Record<ClientPlatform, HeroOffer>;
  const offer = offers[detectClientPlatform(navigator.userAgent)];
  const regular = line.dataset.regular!;
  const built = [...line.childNodes];
  let timer: ReturnType<typeof setTimeout> | undefined;

  const show = element('b', 'show');
  show.setAttribute('aria-hidden', 'true');
  const before = element('i', 'text', offer.before);
  const from = element('i', 'from', offer.from);
  const price = element('i', 'price');
  const now = element('i', 'now', regular);
  const after = element('i', 'text', offer.after);
  // The old price has two places, and the style shows one: below the new price on phones, else beside the line.
  price.append(now, element('s', 'was below', regular));
  show.append(before, ...(offer.from ? [from] : []), price, after, element('s', 'was beside', regular));
  line.replaceChildren(show, element('em', 'sr-only', offer.spoken));

  const finish = () => {
    now.textContent = offer.price;
    before.textContent = offer.before;
    after.textContent = offer.after;
    line.classList.remove('rolling');
    line.classList.add('done');
  };

  const roll = () => {
    const split = (node: HTMLElement) => {
      const characters = [...node.textContent!].map((text) => element('i', 'character', text));
      node.replaceChildren(...characters);
      return characters;
    };
    const characters = split(now);
    paint(line, [...split(before), ...characters, ...split(after), from]);
    const strips: HTMLElement[] = [];
    const target = [...offer.price].filter((character) => /\d/.test(character));
    for (const character of characters) {
      const digit = character.textContent!;
      if (!/\d/.test(digit)) continue;
      const strip = element('i', 'strip');
      strip.append(...digitsBetween(Number(digit), Number(target[strips.length])).map((n) => element('i', '', String(n))));
      strip.style.transitionDelay = `${strips.length * STAGGER}ms`;
      character.className = 'digit';
      character.replaceChildren(element('i', 'place', digit), strip);
      strips.push(strip);
    }
    line.classList.add('rolling');
    void line.offsetWidth; // the start has to be there for the transitions to begin from
    line.classList.add('moved');
    for (const strip of strips) strip.style.transform = `translateY(-${100 - 100 / strip.childElementCount}%)`;
    timer = setTimeout(finish, ROLL + STAGGER * strips.length + 60);
  };

  let observer: IntersectionObserver | undefined;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
  else {
    observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer!.disconnect();
      timer = setTimeout(roll, PAUSE);
    }, { threshold: 1 });
    observer.observe(line);
  }

  document.addEventListener('offer-over', () => {
    observer?.disconnect();
    clearTimeout(timer);
    line.classList.remove('rolling', 'moved', 'done');
    line.replaceChildren(...built);
  }, { once: true });
};
