import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findTopic } from '@/lib/helpTopics';

/**
 * The data page is a promise to people who share their diary with Intake AI. These checks
 * pin what must stay in it, what must never get in, and that both languages say the same.
 */
const read = (lang: 'de' | 'en') => {
  const file = join(process.cwd(), 'content/help/intake-ai-data', `${lang}.md`);
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
};
const bodyOf = (text: string) => text.replace(/^---\n[\s\S]*?\n---\n/, '');
const headings = (text: string) => bodyOf(text).split('\n').filter((line) => line.startsWith('## '));
const tableRows = (text: string) => bodyOf(text).split('\n').filter((line) => line.startsWith('|'));

const de = read('de');
const en = read('en');

describe('data page', () => {
  it('is a topic for both apps, right after the subscription', () => {
    expect(findTopic('intake-ai-data')).toMatchObject({
      area: 'intake-ai',
      slugs: { de: 'intake-ai-daten', en: 'intake-ai-data' },
      platforms: ['ios', 'android'],
    });
    expect(de).toContain('title: "So schützt Intake AI deine Daten"');
    expect(en).toContain('title: "How Intake AI protects your data"');
  });

  it('starts with the version it applies to, and links what applies to earlier ones', () => {
    const first = (text: string) => bodyOf(text).trim().split('\n')[0];
    expect(first(de)).toMatch(/^\*\*Diese Seite gilt ab Version 2\.9 .*getintake\.de\/privacy/);
    expect(first(en)).toMatch(/^\*\*This page applies from version 2\.9 .*getintake\.de\/en\/privacy/);
  });

  it('names OpenAI as the recipient, and not Google', () => {
    for (const text of [de, en]) {
      expect(text).toContain('OpenAI');
      expect(text).not.toMatch(/Gemini|OpenAI (?:oder|or|und|and) Google/);
    }
  });

  it('says before the first heading that it is about the subscription, and what an own key changes', () => {
    const introDe = bodyOf(de).split('\n## ')[0];
    const introEn = bodyOf(en).split('\n## ')[0];
    expect(introDe).toContain('Intake-AI-Abo');
    expect(introDe).toContain('/hilfe/eigener-api-schluessel');
    expect(introEn).toContain('Intake AI subscription');
    expect(introEn).toContain('/en/help/own-api-key');
  });

  it('links the privacy policy in its own language', () => {
    expect(de).toContain('(https://www.getintake.de/privacy)');
    expect(en).toContain('(https://www.getintake.de/en/privacy)');
  });

  it('names country and time zone among what is sent', () => {
    expect(de).toMatch(/^- .*Zeitzone.*Land/m);
    expect(en).toMatch(/^- .*time zone.*country/m);
  });

  it('says at the top what is removed before OpenAI gets it, and that nothing is used for training', () => {
    const top = (text: string) => bodyOf(text).trim().split('\n')[2];
    expect(top(de)).toMatch(/anonymisieren wir sie:\*\* Name, E-Mail-Adresse, Nutzer-ID sowie Ort und Uhrzeit deiner Fotos schicken wir nicht mit.*nie zum Training/);
    expect(top(en)).toMatch(/anonymize your data.*:\*\* we don’t send your name, email address, user ID, or the place and time of your photos.*never uses your data to train/);
  });

  it('says who reads a barcode in a photo, and where the product is looked up', () => {
    expect(de).toMatch(/Barcode, liest dein Handy ihn selbst .*eigenen Lebensmitteln\. Erst wenn du die Frage abschickst.*Datenbank von Intake.*nicht bei Open Food Facts.*Name, Marke und Nährwerte/);
    expect(en).toMatch(/barcode.*your phone reads it itself .*your own foods\. Only once you send the question.*Intake’s database.*not at Open Food Facts.*name, brand and nutrition/);
  });

  it('says that name and brand of a product count as search words, and never that no product names are stored', () => {
    expect(de).toMatch(/Suchwörter .*ohne Konto und Gerät\..*Name und Marke genauso als Suchwörter.*180 Tage.*sieben Monate/);
    expect(en).toMatch(/search words .*without account or device\..*name and brand count as search words.*180 days.*seven months/);
    expect(de).not.toMatch(/Produktname/);
    expect(en).not.toMatch(/product name/);
  });

  it('says that what was read from a label goes along again, but is neither stored nor logged', () => {
    expect(de).toMatch(/von einer Nährwerttabelle abgelesen hat, geht mit späteren Fragen.*wieder mit/);
    expect(en).toMatch(/read from a nutrition label in them goes along again with later questions/);
    expect(de).toMatch(/speichert und protokolliert unser Server weder die Werte noch die Antwort/);
    expect(en).toMatch(/our server neither stores nor logs the values or the answer/);
  });

  it('says that the phone loads recipe pictures itself, and what the website sees then', () => {
    expect(de).toMatch(/Bilder von Rezepten lädt dein Handy direkt von der Website.*Internetadresse deines Handys/);
    expect(en).toMatch(/Your phone loads pictures of recipes straight from the website.*your phone’s internet address/);
  });

  it('names calories burned with weight and activities', () => {
    expect(de).toMatch(/\*\*Gewicht, Aktivitäten und Kalorienverbrauch,/);
    expect(en).toMatch(/\*\*Weight, activities and calories burned,/);
  });

  it('says that estimates need a yes of their own, which turns on nothing else', () => {
    expect(de).toMatch(/^- \*\*Nur Schätzungen:\*\*.*Dein Tag“ und Gesundheitsdaten aus\. Ohne deine Zustimmung wird über das Abo nichts geschätzt\.$/m);
    expect(en).toMatch(/^- \*\*Estimates only:\*\*.*health data stay off\. Without your consent, nothing is estimated through the subscription\.$/m);
  });

  it('says what each switch does: the assistant, the consent for both, and the field that changes no consent', () => {
    expect(de).toMatch(/^- \*\*Ausschalten:\*\*.*„Intake-AI-Assistent“ schaltest du Fragen, Tipps und „Dein Tag“ aus\. Hast du Schätzungen einzeln zugestimmt, gilt das weiter\. .*„Zustimmung widerrufen“ nimmst du beides zurück.*„Feld in der Leiste“.*ändert nichts an deiner Zustimmung\.$/m);
    expect(en).toMatch(/^- \*\*Turning it off:\*\*.*“Intake AI assistant” turns off questions, tips and “Your day”\. If you agreed to estimates separately, that still applies\. .*“Withdraw consent” takes back both.*changes nothing about your consent\.$/m);
  });

  it('names the abilities Intake AI may suggest: at most three, only names, only after consent', () => {
    expect(de).toMatch(/^- welche Funktionen Intake AI dir gerade vorschlagen darf.*höchstens drei, nur ihre Namen und erst, wenn du zugestimmt hast$/m);
    expect(en).toMatch(/^- which abilities Intake AI may suggest to you right now.*three at most, only their names and only once you have agreed$/m);
  });

  it('says what of a recipe page goes to OpenAI, that the steps are compared, and that neither is stored', () => {
    expect(de).toMatch(/An OpenAI gehen Name und Adresse der Seite und das Rezept mit Zutaten und Zubereitung.*vergleicht sie mit der Seite.*speichert dabei weder die Seite noch die Schritte/);
    expect(en).toMatch(/OpenAI gets the name and address of the page and the recipe with its ingredients and preparation.*compares them with the page.*stores neither the page nor the steps/);
  });

  it('says what a reported answer sends, only on the tap, without the sender, and for how long', () => {
    expect(de).toMatch(/Wenn deine App-Version „Antwort melden“ anbietet.*Antwort, der Grund, dein Kommentar.*erst mit deinem Tipp auf „Senden“.*in der EU, ohne festzuhalten, von wem sie kommt.*nach 90 Tagen/);
    expect(en).toMatch(/If your app version offers “Report answer”.*answer, the reason, your comment.*only when you tap “Send”.*in the EU without recording who it comes from.*after 90 days/);
  });

  it('makes no absolute promise', () => {
    expect(de).not.toMatch(/(?:vollständig|komplett|völlig) anonym|nicht zurückverfolg|100 ?%|absolut sicher/i);
    expect(en).not.toMatch(/(?:completely|fully|totally) anonymous|can[’']t be traced|cannot be traced|100 ?%/i);
  });

  it('uses no technical terms, except the name of the own key', () => {
    for (const text of [de, en]) {
      // Link targets may have them, the reader doesn't see those.
      expect(bodyOf(text).replace(/\]\([^)]*\)/g, ']').replace(/API-Schlüssel|API key/, '')).not.toMatch(/\bAPI\b|\btokens?\b|metadat|endpoint|server log/i);
    }
  });

  it('has the same headings and table rows in both languages', () => {
    expect(headings(de).length).toBeGreaterThan(0);
    expect(headings(en)).toHaveLength(headings(de).length);
    expect(tableRows(de).length).toBeGreaterThan(0);
    expect(tableRows(en)).toHaveLength(tableRows(de).length);
  });
});

describe('the day card in “Tips and Your day”', () => {
  const page = (lang: 'de' | 'en') => readFileSync(join(process.cwd(), 'content/help/intake-ai-messages', `${lang}.md`), 'utf8');

  it('shows one thing that fits the moment, and not what is left of the calories', () => {
    expect(page('de')).toMatch(/eine Sache, die gerade passt[\s\S]*höchstens dreimal am Tag[\s\S]*Am Anfang ist „Dein Tag“ aus\.[\s\S]*„Heute-Seite bearbeiten“/);
    expect(page('en')).toMatch(/one thing on Today that fits the moment[\s\S]*three times a day at most[\s\S]*“Your day” is off at first\.[\s\S]*“Edit Today Page”/);
    expect(page('de')).not.toMatch(/noch übrig|keine Kalorien/);
    expect(page('en')).not.toMatch(/what is left|no calories/);
  });
});
