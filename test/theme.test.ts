// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync('dist/' + file, 'utf8');

function page(dark: boolean, saved?: string, blocked = false) {
  const html = read('index.html');
  const script = html.match(/<script[^>]*>[^<]*intake-theme[\s\S]*?<\/script>/)?.[0];
  const picker = html.match(/<select[^>]*data-theme-picker[\s\S]*?<\/select>/)?.[0];
  const dom = new JSDOM(`<html class="dark"><head><meta name="theme-color"></head><body>${picker}</body></html>`, {
    url: 'https://example.test/', runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const w = dom.window;
  const system = Object.assign(new w.EventTarget(), { matches: dark });
  w.matchMedia = () => system;
  if (saved) w.localStorage.setItem('intake-theme', saved);
  if (blocked) Object.defineProperty(w, 'localStorage', { get() { throw new Error('blocked'); } });
  w.eval(script!.replace(/^<script[^>]*>|<\/script>$/g, ''));
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  const select = w.document.querySelector('select')!;
  return {
    w, select, root: w.document.documentElement,
    choose(value: string) {
      select.value = value;
      select.dispatchEvent(new w.Event('change'));
    },
    setDark(value: boolean) {
      system.matches = value;
      system.dispatchEvent(new w.Event('change'));
    },
  };
}

describe('site appearance', () => {
  it('ships the picker and early theme resolution on every page', () => {
    const pages = readdirSync('dist', { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.html'));
    expect(pages.length).toBeGreaterThan(0);
    for (const file of pages) {
      const html = read(file);
      expect(html.split('</head>')[0]).toContain('intake-theme');
      expect(html.match(/<select[^>]*data-theme-picker/g)).toHaveLength(1);
    }
  });
  it('follows OS changes until overridden and resumes after selecting system', () => {
    const p = page(false);
    expect(p.root.className).toBe('light');
    expect(p.select.value).toBe('system');
    p.setDark(true);
    expect(p.root.className).toBe('dark');
    p.choose('light');
    p.setDark(false);
    p.setDark(true);
    expect(p.root.className).toBe('light');
    expect(p.w.localStorage.getItem('intake-theme')).toBe('light');
    p.choose('system');
    expect(p.w.localStorage.getItem('intake-theme')).toBeNull();
    expect(p.root.className).toBe('dark');
    p.w.close();
  });
  it('restores a saved override and responds to another tab', () => {
    const p = page(false, 'dark');
    expect(p.select.value).toBe('dark');
    expect(p.root.className).toBe('dark');
    p.w.localStorage.removeItem('intake-theme');
    p.w.dispatchEvent(new p.w.StorageEvent('storage', { key: 'intake-theme' }));
    expect(p.root.className).toBe('light');
    p.w.close();
  });
  it('works on the current page with storage blocked', () => {
    const p = page(true, undefined, true);
    p.choose('light');
    expect(p.root.className).toBe('light');
    p.w.close();
  });
});
