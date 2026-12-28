import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import urls from './fixtures/production-urls.json';
import { docsUrl, loadHelpManifest } from '../src/lib/helpTopics';

const distFileFor = (route: string) =>
  route === '/' ? join('dist', 'index.html') : join('dist', route.slice(1), 'index.html');

const read = (route: string) => readFileSync(distFileFor(route), 'utf8');

const visibleWords = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;

describe('build output', () => {
  it('emits an HTML file for every frozen production URL', () => {
    const missing = urls.filter((route) => !existsSync(distFileFor(route)));
    expect(missing).toEqual([]);
  });

  // The entire point of the migration: crawlers must receive the real page, not a
  // 200-word shell. The old prerender-seo.js shadow copy of / was ~200 words.
  it.each([
    ['/', 800],
    ['/funktionen', 300],
    ['/kalorienzaehler-ohne-abo', 200],
    ['/hilfe', 600],
    ['/vergleiche/yazio-alternative', 250],
  ])('serves substantial crawlable content on %s', (route, minWords) => {
    expect(visibleWords(read(route))).toBeGreaterThan(minWords);
  });

  // Every remaining FAQ answer must stay in the static HTML so it stays crawlable.
  it('includes FAQ questions in the static HTML of the help pages', () => {
    expect(read('/hilfe')).toContain('Ist Intake ein Abo-Modell?');
    expect(read('/en/help')).toContain('Is Intake a subscription-based app?');
  });

  describe('help home', () => {
    it('opens with the docs hero, the only h1, linking the docs in the page language', () => {
      for (const [route, title, cta, href] of [
        ['/hilfe', 'Wie geht das in Intake?', 'Zu den Docs', 'https://docs.getintake.de'],
        ['/en/help', 'How do I do that in Intake?', 'Open the docs', 'https://docs.getintake.de/en'],
      ]) {
        const html = read(route);
        const main = html.slice(html.indexOf('<main'));
        // The hero is the first block of the page.
        expect(main.indexOf('data-docs-hero')).toBeGreaterThan(-1);
        expect(main.indexOf('data-docs-hero')).toBeLessThan(main.indexOf('data-faq-section'));
        expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
        expect(html).toMatch(new RegExp(`<h1[^>]*>\\s*${title.replace(/\?/g, '\\?')}\\s*</h1>`));
        const link = /<a[^>]*data-docs-link[^>]*>[\s\S]*?<\/a>/.exec(html)?.[0] ?? '';
        expect(link).toContain(`href="${href}"`);
        expect(link).toContain(cta);
        // Every link into the docs opens in a new tab, so getintake.de stays open.
        expect(link).toContain('target="_blank"');
        for (const docsLink of html.matchAll(/<a[^>]*href="https:\/\/docs\.getintake\.de[^"]*"[^>]*>/g)) {
          expect(docsLink[0]).toContain('target="_blank"');
          expect(docsLink[0]).toContain('rel="noopener"');
        }
        expect(html).toContain('Intake Docs');
      }
    });

    it('has no topic search, topic index or links to topic pages on getintake.de', () => {
      for (const route of ['/hilfe', '/en/help']) {
        const html = read(route);
        expect(html).not.toContain('data-help-search');
        expect(html).not.toContain('data-help-index');
        expect(html).not.toContain('data-help-topics');
      }
      expect([...read('/hilfe').matchAll(/href="(\/hilfe\/[^"]*)"/g)]).toEqual([]);
      expect([...read('/en/help').matchAll(/href="(\/en\/help\/[^"]*)"/g)]).toEqual([]);
    });

    it('lists the docs sections, linking only published docs topics in the page language', () => {
      const topicFiles = (lang: string) =>
        loadHelpManifest().topics.flatMap((topic) => {
          const file = join('content/help', topic.id, `${lang}.md`);
          return existsSync(file) ? [{ id: topic.id, text: readFileSync(file, 'utf8') }] : [];
        });
      const isDraft = (text: string) => /^draft:\s*true\s*$/m.test(text.split(/^---$/m)[1] ?? '');
      const drafts = new Set(['de', 'en'].flatMap((lang) => topicFiles(lang).filter((f) => isDraft(f.text)).map((f) => f.id)));
      const published = loadHelpManifest()
        .topics.map((topic) => topic.id)
        .filter((id) => !drafts.has(id) && ['de', 'en'].every((lang) => existsSync(join('content/help', id, `${lang}.md`))));
      expect(published.length).toBeGreaterThan(0);

      for (const [route, lang] of [['/hilfe', 'de'], ['/en/help', 'en']] as const) {
        const html = read(route);
        const grid = /<section[^>]*data-docs-sections[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
        expect(grid).not.toBe('');
        const hrefs = [...grid.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
        expect([...hrefs].sort()).toEqual(published.map((id) => docsUrl(id, lang)).sort());
        // The section grid sits between the docs hero and the FAQ.
        expect(html.indexOf('data-docs-hero')).toBeLessThan(html.indexOf('data-docs-sections'));
        expect(html.indexOf('data-docs-sections')).toBeLessThan(html.indexOf('data-faq-section'));
      }
    });

    it('keeps only the pre-purchase questions in the FAQ', () => {
      expect(read('/hilfe')).not.toContain('Kann ich Intake personalisieren?');
      expect(read('/en/help')).not.toContain('What data does Intake read from Apple Health / Health Connect?');
    });
  });

  // Astro resolves src/assets imports to ImageMetadata objects, not URL strings the
  // way the old Vite setup did. `<img src={logo} />` silently emits "[object Object]",
  // which broke the logo, both store badges and the phone bezel on the homepage.
  it('resolves every image src to a real URL, never "[object Object]"', () => {
    for (const route of ['/', '/en', '/funktionen', '/whats-new/2.5.1']) {
      expect(read(route)).not.toContain('[object Object]');
    }
    expect(read('/')).toMatch(/src="\/_astro\/app-store-badge\.[\w-]+\.svg"/);
  });

  it('pairs translated slugs with reciprocal hreflang', () => {
    for (const route of ['/funktionen', '/en/features']) {
      const html = read(route);
      expect(html).toContain('hreflang="de" href="https://www.getintake.de/funktionen"');
      expect(html).toContain('hreflang="en" href="https://www.getintake.de/en/features"');
    }
  });

  it('overrides title per What’s New entry rather than reusing the index title', () => {
    expect(read('/whats-new/2.5.1')).toContain('<title>Was ist neu in Intake 2.5.1 | Intake</title>');
  });

  describe('help topics moved to docs.getintake.de', () => {
    it('builds no help topic pages and lists none in the sitemap', () => {
      for (const route of ['/hilfe/mahlzeit-kopieren', '/en/help/copy-meal', '/hilfe/ipad-iphone-duo']) {
        expect(existsSync(distFileFor(route))).toBe(false);
      }
      const sitemap = readFileSync(join('dist', 'sitemap-0.xml'), 'utf8');
      expect(sitemap).not.toContain('/hilfe/mahlzeit-kopieren<');
      expect(sitemap).not.toContain('/en/help/copy-meal<');
      expect(sitemap).toContain('<loc>https://www.getintake.de/hilfe</loc>');
    });

    it('builds no BYOK guide pages any more and links the guide in the docs', () => {
      expect(existsSync(distFileFor('/hilfe/eigener-api-schluessel'))).toBe(false);
      expect(existsSync(distFileFor('/en/help/own-api-key'))).toBe(false);
      expect(read('/intake-ai')).toContain('href="https://docs.getintake.de/byok-guide"');
      expect(read('/en/intake-ai')).toContain('href="https://docs.getintake.de/en/byok-guide"');
    });
  });
});

describe('recipe pages', () => {
  const RECIPES = [
    {
      route: '/rezepte/gnocchi-tomate-basilikum',
      lang: 'de',
      name: 'Gnocchi mit Tomaten und Basilikum',
      recipeYield: '2 Portionen',
      times: ['5 Min.', '15 Min.', '20 Min.'],
      ingredients: ['500 g Gnocchi', '400 g Kirschtomaten', '2 Knoblauchzehen', '1 EL Olivenöl', '20 g Basilikum', '40 g Parmesan'],
      nutrition: ['585 kcal', '19 g', '94 g', '13 g'],
      credit: 'Foto: Celia Ferreira, Pexels',
    },
    {
      route: '/en/recipes/gnocchi-tomato-basil',
      lang: 'en',
      name: 'Gnocchi with tomatoes and basil',
      recipeYield: '2 servings',
      times: ['5 min', '15 min', '20 min'],
      ingredients: ['500 g gnocchi', '400 g cherry tomatoes', '2 garlic cloves', '1 tbsp olive oil', '20 g basil', '40 g Parmesan'],
      nutrition: ['585 kcal', '19 g', '94 g', '13 g'],
      credit: 'Photo: Celia Ferreira, Pexels',
    },
  ];
  const UNLISTED = RECIPES.map(({ route }) => route);

  const textOf = (html: string) =>
    html
      .replace(/<(script|style|title)\b[\s\S]*?<\/\1>/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const jsonLd = (html: string) =>
    [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const robots = (html: string) => [...html.matchAll(/<meta name="robots" content="([^"]*)"/g)].map((m) => m[1]);

  it.each(RECIPES)('describes in its data what $route shows', ({ route, lang, name, recipeYield, times, ingredients, nutrition }) => {
    const html = read(route);
    const text = textOf(html);
    const recipes = jsonLd(html).filter((node) => node['@type'] === 'Recipe');
    expect(recipes).toHaveLength(1);
    const [recipe] = recipes;

    expect(recipe).toMatchObject({
      name,
      inLanguage: lang,
      recipeYield,
      prepTime: 'PT5M',
      cookTime: 'PT15M',
      totalTime: 'PT20M',
      recipeIngredient: ingredients,
      author: { '@type': 'Organization', name: 'Intake' },
      nutrition: {
        '@type': 'NutritionInformation',
        calories: nutrition[0],
        proteinContent: nutrition[1],
        carbohydrateContent: nutrition[2],
        fatContent: nutrition[3],
      },
    });
    expect(recipe.image).toMatch(/^https:\/\/www\.getintake\.de\/.+\.(png|jpe?g|webp)$/);
    expect(existsSync(join('dist', new URL(recipe.image).pathname))).toBe(true);

    expect(html).toMatch(new RegExp(`<h1[^>]*>\\s*${name}\\s*</h1>`));
    const { calories, proteinContent, carbohydrateContent, fatContent, servingSize } = recipe.nutrition;
    const steps = recipe.recipeInstructions.map((step: { text: string }) => step.text);
    expect(steps.length).toBeGreaterThanOrEqual(4);
    for (const shown of [
      recipe.description, recipeYield, ...times, ...recipe.recipeIngredient, ...steps,
      calories, proteinContent, carbohydrateContent, fatContent, servingSize,
    ]) {
      expect(text).toContain(shown);
    }
  });

  it.each(RECIPES)('$route shows its photo, names who took it and gives it to programs', ({ route, credit }) => {
    const html = read(route);
    const [recipe] = jsonLd(html).filter((node) => node['@type'] === 'Recipe');
    const { pathname } = new URL(recipe.image);
    expect(html).toContain(`<img src="${pathname}"`);
    expect(textOf(html)).toContain(credit);
    const photo = readFileSync(join('dist', pathname), 'latin1');
    expect(photo).not.toMatch(/Exif|ns\.adobe\.com|Photoshop|ICC_PROFILE|xpacket/);
  });

  it.each(UNLISTED)('%s is for nobody to find, and has no app banner', (route) => {
    const html = read(route);
    expect(robots(html)).toEqual(['noindex, nofollow']);
    expect(html).not.toContain('apple-itunes-app');
    expect(html).not.toContain('hreflang=');
  });

  it('is named on no other page, in no sitemap and in no text file', () => {
    const files = readdirSync('dist', { recursive: true, encoding: 'utf8' }).filter((file) => /\.(html|xml|txt)$/.test(file));
    expect(files.some((file) => file.startsWith('sitemap'))).toBe(true);
    const named = files.flatMap((file) =>
      UNLISTED.filter((route) => join('dist', file) !== distFileFor(route) && readFileSync(join('dist', file), 'utf8').includes(route))
        .map((route) => `${file} names ${route}`),
    );
    expect(named).toEqual([]);
  });

  it('leaves every other page open for search engines, with the app banner', () => {
    const own = UNLISTED.map(distFileFor);
    const pages = readdirSync('dist', { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.html'))
      .map((file) => join('dist', file))
      .filter((file) => !own.includes(file));
    expect(pages.length).toBeGreaterThan(90);
    for (const page of pages) {
      const html = readFileSync(page, 'utf8');
      expect(robots(html), page).toEqual(['index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1']);
      expect(html, page).toContain('<meta name="apple-itunes-app" content="app-id=6757768955"');
    }
  });
});
