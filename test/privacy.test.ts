import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { textOf } from './helpers/textOf';

/**
 * The privacy policy is legal text about health-related data. These checks pin what it must
 * name about Intake AI in both languages, and what must never get in. They read the built pages.
 */
const mainOf = (route: string) =>
  readFileSync(join(process.cwd(), 'dist', route, 'index.html'), 'utf8').match(/<main[\s\S]*?<\/main>/)?.[0] ?? '';
const sectionOf = (html: string, number: number) =>
  (html.match(/<section[\s\S]*?<\/section>/g) ?? []).find((section) => textOf(section).startsWith(`${number}. `)) ?? '';
const count = (html: string, tag: string) => [...html.matchAll(new RegExp(`<${tag}[\\s>]`, 'g'))].length;

const pages = { de: mainOf('privacy'), en: mainOf('en/privacy') };
const processed = {
  de: pages.de.slice(pages.de.indexOf('d) Intake AI'), pages.de.indexOf('3. Wofür')),
  en: pages.en.slice(pages.en.indexOf('d) Intake AI'), pages.en.indexOf('3. How We')),
};
const storage = { de: sectionOf(pages.de, 4), en: sectionOf(pages.en, 4) };
const sharing = { de: sectionOf(pages.de, 5), en: sectionOf(pages.en, 5) };
const deleting = { de: sectionOf(pages.de, 7), en: sectionOf(pages.en, 7) };

type Point = [name: string, where: { de: string; en: string }, de: RegExp[], en: RegExp[]];

const points: Point[] = [
  ['what goes with a question', processed,
    [/deine Frage/, /Teile deines Tagebuchs/, /Ziele/, /Wasser/, /Fasten/, /Notizen/, /übrigen Kalorien für heute, dazu Protein, Kohlenhydrate und Fett/, /Datum und Uhrzeit/, /Sprache, Land und Einheiten/, /bis zu sechs vorherige Fragen und Antworten/, /Foto/],
    [/your question/, /parts of your diary/, /goals/, /water/, /fasting/, /notes/, /calories left for today, plus the protein, carbs and fat/, /date and time/, /language, country and units/, /up to six earlier questions and answers/, /photo/]],
  ['what is removed before OpenAI gets it, and no training', processed,
    [/anonymisieren wir sie: Name, E-Mail-Adresse und Nutzer-ID schicken wir nicht mit, ab Version 2.9 auch nicht Ort und Uhrzeit deiner Fotos/, /nie zum Training seiner KI/],
    [/anonymize your data before it goes to OpenAI: we don’t send your name, email address or user ID, and from version 2.9 we don’t send the place and time of your photos either/, /never uses your data to train its AI/]],
  ['activity calories without the separate choice', processed, [/Deine übrigen Kalorien für heute, .{0,120}Aktivitätskalorien enthalten, auch ohne .{0,160}auch bei „Dein Tag“/], [/Your calories left for today, .{0,140}include activity calories, even without .{0,160}also with “Your day”/]],
  ['the ingredient names with a question', processed, [/Tagebucheinträge, Rezepte und übliche Mahlzeiten mit den Namen ihrer Zutaten/], [/diary entries, recipes and usual meals with the names of their ingredients/]],
  ['how many notes go along with a question', processed, [/bis zu zehn deiner gespeicherten Notizen/], [/up to ten of your saved notes/]],
  ['all notes and the ingredient names for the day card', processed, [/„Dein Tag“ alle deine Notizen.{0,120}Namen ihrer Zutaten/], [/“Your day”, all your notes.{0,120}names of their ingredients/]],
  ['notes and conversations after a withdrawal', processed,
    [/Notizen und Unterhaltungen .{0,60}nicht gelöscht, siehe Abschnitt 7/],
    [/not delete notes and conversations, see section 7/]],
  ['weight, measurements and activities only with the choice', processed,
    [/Gewicht, Körpermaße, Aktivitäten und Kalorienverbrauch/, /Apple Health oder Health Connect/, /am Anfang aus/, /selbst .{0,40}Gesundheit/],
    [/Weight, body measurements, activities and calories burned/, /Apple Health or Health Connect/, /off at first/, /yourself .{0,40}health/]],
  ['what goes along with both tips and the day card', processed, [/Bei beidem gehen auch Datum und Uhrzeit, Sprache, Einheiten, deine Ziele/], [/With both, the date and time, language, units, your goals/]],
  ['tips and the day card without a question', processed, [/Tipps/, /„Dein Tag“/, /ohne dass du eine Frage stellst/], [/Tips/, /“Your day”/, /without you asking a question/]],
  ['what our server gets besides', processed,
    [/iOS oder Android/, /App-Version/, /Zeitzone/, /Konto[^.]{0,20} ohne Name und E-Mail-Adresse/, /Installations-ID/, /Anfrage-ID/, /Kaufnachweis/, /Apple oder Google/],
    [/iOS or Android/, /app version/, /time zone/, /account without a name or email address/, /installation ID/, /request ID/, /proof of purchase/, /Apple or Google/]],
  ['consent and withdrawing it', processed,
    [/„Ausprobieren“/, /jederzeit/, /Intake-AI-Einstellungen/, /für die Zukunft/],
    [/“Try it out”/, /at any time/, /Intake AI settings/, /for the future/]],
  ['a separate consent to estimates stays when only the assistant is off', processed,
    [/Schaltest du nur den Assistenten aus, gilt eine einzelne Zustimmung zu Schätzungen weiter\./],
    [/If you only turn off the assistant, a separate consent to estimates stays in effect\./]],
  ['what a withdrawal leaves as it is', processed,
    [/Die Verarbeitung bis zum Widerruf bleibt davon unberührt\./],
    [/Withdrawing your consent does not affect processing up to that point,/]],
  ['own key', processed, [/API-Schlüssel/, /direkt vom Handy/], [/API key/, /straight from your phone/]],
  ['dictation', processed, [/Spracherkennung deines Handys/], [/phone’s speech recognition/]],
  ['content is not stored, the usage record is', storage,
    [/Inhalt .{0,120}(?:speichert|speichern|protokolliert)/, /Nutzungseintrag/, /Zeitpunkt/, /Art der Anfrage/, /Modell/, /Tokens/, /Kosten/, /Dauer/, /Status/, /Abo-Nummer/, /Nutzungseintrag.*(?:gelöscht|löschen)/],
    [/not store or log the content of questions/, /usage record/, /time/, /kind of request/, /model/, /tokens/, /cost/, /duration/, /status/, /subscription number/, /usage record.*delete/]],
  ['how long the server keeps usage records and results', storage, [/Nach 13 Monaten/, /Dieses Ergebnis.{0,20}innerhalb von 24 Stunden/, /Sicherungskopien.{0,60}eine Woche/], [/after 13 months/, /this result within 24 hours/, /Backup copies.{0,80}another week/]],
  ['label scans outside a conversation are an exception', storage, [/Schätzungen und gescannten Nährwerttabellen außerhalb der Unterhaltungen/], [/estimates and scanned nutrition labels outside the conversations/]],
  ['label scans from a conversation are not stored', storage, [/in einer Unterhaltung eine Nährwerttabelle, speichert und protokolliert unser Server weder die Werte noch die Antwort/, /in einem Formular.{0,60}speichert er das Ergebnis auch nicht/], [/in a conversation, our server neither stores nor logs the values or the answer/, /in a form.{0,60}does not store the result either/]],
  ['what was read from a label goes along again', processed, [/von einer Nährwerttabelle abgelesen hat, also Werte und.{0,40}Name und Marke/], [/read from a nutrition label, meaning the values and.{0,40}name and brand/]],
  ['the barcode lookup and the brand of found products', processed, [/Barcode, liest dein Handy ihn selbst.{0,60}eigenen Lebensmitteln\. Erst wenn du die Frage abschickst.{0,120}nicht bei Open Food Facts.{0,100}Name, Marke und Nährwerte/], [/barcode.{0,40}your phone reads it itself.{0,60}your own foods\. Only once you send the question.{0,120}not at Open Food Facts.{0,80}name, brand and nutrition/]],
  ['activity calories can be worked out from the week', processed, [/aus den Zahlen der Woche lassen sich Aktivitätskalorien aber manchmal ausrechnen/], [/activity calories can sometimes be worked out from the week’s figures/]],
  ['search words', storage, [/Suchwörter/, /Name und Marke genauso als Suchwörter/, /180 Tage/, /sieben Monate/], [/search words/i, /name and brand count as search words/, /180 days/, /seven months/]],
  ['notes and conversations stay on the device', storage, [/Notizen und Unterhaltungen/, /Backup/, /Export/], [/notes and conversations/i, /backup/, /export/]],
  ['OpenAI and how long it keeps requests', storage, [/OpenAI/, /30 Tage/, /Gesetz/, /Schaden/, /sexuellen Missbrauchs von Kindern/], [/OpenAI/, /30 days/, /law/, /harm/, /child sexual abuse/]],
  ['OpenAI is the only recipient of requests', sharing,
    [/nur an OpenAI/, /Name/, /E-Mail-Adresse/, /Konto-ID/, /Installations-ID/, /Abo-Nummer/, /IP-Adresse/, /nie zum Training/],
    [/only to OpenAI/, /name/, /email address/, /account ID/, /installation ID/, /subscription number/, /IP address/, /never uses this data to train/]],
  ['pictures of recipes are loaded by the phone, so the site sees its address', sharing, [/Bilder von Rezepten lädt dein Handy direkt von der Website.{0,220}IP-Adresse deines Handys/], [/Pictures of recipes are loaded by your phone straight from the website.{0,220}your phone’s IP address/]],
  ['hosting and place of processing', sharing, [/Supabase/, /Irland/, /EU/], [/Supabase/, /Ireland/, /EU/]],
  ['processing agreements and transfers outside the EU', sharing,
    [/in unserem Auftrag\. Unser Vertragspartner ist OpenAI Ireland Ltd\..*außerhalb der EU.*nur auf Grundlage der Standardvertragsklauseln der EU oder eines Angemessenheitsbeschlusses/, /Supabase.{0,60}Vertrag zur Auftragsverarbeitung.*IP-Adresse.*Standardvertragsklauseln/],
    [/on our behalf\. Our contracting party is OpenAI Ireland Ltd\..*outside the EU.*only on the basis of the EU’s standard contractual clauses or an adequacy decision/, /Supabase.{0,60}data processing agreement.*IP address.*standard contractual clauses/]],
  ['iCloud sync is on at first, and the backups on Android', pages, [/Sync über iCloud am Anfang eingeschaltet/, /Google Drive einschalten/, /System-Backup von Android/], [/sync through iCloud is on at first/, /backup in your Google Drive/, /Android’s system backup/]],
  ['Open Food Facts for a barcode that is missing', processed, [/direkt bei Open Food Facts suchen.{0,80}IP-Adresse/], [/directly at Open Food Facts.{0,80}IP address/]],
  ['a missing barcode on our server, with the account without a name', processed, [/Unser Server speichert den fehlenden Barcode mit Sprache, Land und der ID deines Kontos ohne Namen/], [/Our server stores the missing barcode with language, country and the ID of your account without a name/]],
  ['the barcode reader on Android: what Google gets and what not, purpose, legal basis and transfer', processed,
    [/Auf Android liest die App Barcodes mit ML Kit.{0,80}auf deinem Handy ausgewertet\. Weder das Bild noch der gelesene Barcode gehen dabei an Google\. .{0,200}Kennung für diese Installation.*berechtigtes Interesse, Barcodes zuverlässig.{0,60}\(Art\. 6 Abs\. 1 f DSGVO\)\. .{0,100}in den USA.*Angemessenheitsbeschlüsse.*Standardvertragsklauseln.*Datenschutzerklärung von Google/],
    [/On Android, the app reads barcodes with ML Kit.{0,80}processed on your phone\. Neither the picture nor the barcode read from it goes to Google in the process\. .{0,200}identifier for this installation.*legitimate interest in reading barcodes reliably.{0,60}\(Art\. 6\(1\)\(f\) GDPR\)\. .{0,100}in the United States.*adequacy decisions.*standard contractual clauses.*Google’s privacy policy/]],
  ['the barcode reader among the recipients', sharing, [/Auf Android sendet außerdem der Barcode-Leser technische Angaben an Google, siehe Abschnitt 2e/], [/On Android, the barcode reader also sends technical details to Google, see section 2e/]],
  ['legal basis for products and barcodes', processed, [/berechtigtes Interesse, die Lebensmittel-Datenbank richtig und vollständig zu halten \(Art\. 6 Abs\. 1 f DSGVO\)/], [/legitimate interest in keeping the food database correct and complete \(Art\. 6\(1\)\(f\) GDPR\)/]],
  ['the number that is needed to delete usage records', deleting, [/brauchen wir deine Abo-Nummer.*Bestellnummer aus der Kaufbestätigung/], [/need your subscription number.*order number from the receipt/]],
  ['the question before the first estimate', processed,
    [/vor der ersten Schätzung mit dem Abo.*schaltet das Fragen, Tipps, „Dein Tag“ und Gesundheitsdaten nicht ein\. Ohne eine dieser Zustimmungen wird über das Abo nichts geschätzt/, /Der Widerruf gilt für Fragen und für Schätzungen/, /bleibt auch ab Version 2\.9 die Grundlage für Schätzungen/],
    [/Before the first estimate with the subscription.*does not turn on questions, tips, “Your day” or health data\. Without either consent, nothing is estimated through the subscription/, /covers both questions and estimates/, /remains the basis for estimates from version 2\.9/]],
  ['reported answers', processed,
    [/Wenn deine App-Version „Antwort melden“ anbietet/, /Erst wenn du auf „Senden“ tippst/, /Text der Antwort, den Grund.{0,40}Kommentar/, /Deine Frage, deine Fotos und der Rest der Unterhaltung gehören nicht dazu/, /Datenbank in der EU, aber nicht, von wem sie kommt/, /Nach 90 Tagen löschen wir sie/, /Regeln der App-Stores einzuhalten\. Rechtsgrundlage ist unser berechtigtes Interesse daran \(Art\. 6 Abs\. 1 f DSGVO\)/],
    [/If your app version offers “Report answer”/, /only when you tap “Send”/, /text of the answer, the reason.{0,40}comment/, /Your question, your photos and the rest of the conversation are not part of it/, /database in the EU, but not who it comes from/, /delete them automatically after 90 days/, /rules of the app stores\. The legal basis is our legitimate interest in doing so \(Art\. 6\(1\)\(f\) GDPR\)/]],
  ['consent to health data in a report, and withdrawing it', processed,
    [/Enthält die Antwort oder dein Kommentar Gesundheitsdaten.{0,60}zum Prüfen und Verbessern der Antworten mit deiner ausdrücklichen Einwilligung\. Du gibst sie mit dem Tipp auf „Senden“ \(Art\. 6 Abs\. 1 a und Art\. 9 Abs\. 2 a DSGVO\)/, /diese Einwilligung jederzeit für die Zukunft widerrufen/, /nicht speichern, von wem eine Meldung kommt, können wir deine aber nur finden, wenn du sie uns beschreibst.{0,140}wann du die Meldung geschickt hast/, /Nach 90 Tagen wird sie in jedem Fall gelöscht/],
    [/If the answer or your comment contains health data.{0,60}to review and improve the answers with your explicit consent\. You give it by tapping “Send” \(Art\. 6\(1\)\(a\) and Art\. 9\(2\)\(a\) GDPR\)/, /withdraw this consent at any time with effect for the future/, /do not store who a report comes from, we can only find yours if you describe it to us.{0,120}the time you sent the report/, /deleted after 90 days in any case/]],
  ['a reported answer is an exception to not storing answers', storage, [/Eine Antwort speichern wir außerdem, wenn du sie uns meldest, siehe Abschnitt 2d/], [/We also store an answer if you report it to us, see section 2d/]],
  ['legal bases', processed, [/Einwilligung \(Art\. 6 Abs\. 1 a und Art\. 9 Abs\. 2 a DSGVO\)/, /Art\. 6 Abs\. 1 b/, /berechtigtes Interesse \(Art\. 6 Abs\. 1 f/], [/consent \(Art\. 6\(1\)\(a\) and Art\. 9\(2\)\(a\) GDPR\)/, /Art\. 6\(1\)\(b\)/, /legitimate interest \(Art\. 6\(1\)\(f\)/]],
  ['recipe addresses and recipe search', sharing, [/Rezept.{0,120}unser Server/, /Websuche von OpenAI/], [/recipe.{0,120}our server/i, /OpenAI’s web search/]],
  ['what is deleted on request, and what is needed to find it', deleting,
    [/Eingereichte Produkte, Korrekturen, gemeldete Probleme und fehlende Barcodes: das Produkt oder den Barcode und wann/, /Gemeldete Antworten von Intake AI: den Text der Antwort.{0,40}und wann/],
    [/Submitted products, corrections, reported problems and missing barcodes: the product or the barcode and when/, /Reported answers from Intake AI: the text of the answer.{0,40}and the time/]],
  ['what is kept after a request, and how long', deleting,
    [/13 Monaten.*24 Stunden.*90 Tagen.*fehlende Barcodes löschen wir nicht automatisch/, /eine Woche/, /Lebensmittel-Datenbank übernommen.*bleiben dort/, /sieben Monate/, /Konto ohne Namen.*Installationsquelle.*nicht automatisch/, /30 Tage/],
    [/13 months.*24 hours.*90 days.*missing barcodes automatically/, /another week/, /added to our food database.*stays there/, /seven months/, /account without a name.*install source.*not deleted automatically/, /30 days/]],
  ['deleting', deleting, [/Notizen/, /Unterhaltungen/, /Nutzungseintr/], [/notes/i, /conversations/i, /usage record/]],
];

describe('privacy policy', () => {
  it.each(points)('names in both languages: %s', (_name, where, de, en) => {
    for (const pattern of de) expect(textOf(where.de)).toMatch(pattern);
    for (const pattern of en) expect(textOf(where.en)).toMatch(pattern);
  });

  it('names OpenAI, and not Gemini, for the subscription and the check of products', () => {
    for (const html of Object.values(pages)) expect(textOf(html)).not.toMatch(/Gemini/);
    expect(textOf(pages.de)).toMatch(/fehlende Barcodes prüfen wir auch mit KI.{0,120}ID deines Kontos ohne Namen an OpenAI gehen/);
    expect(textOf(pages.en)).toMatch(/missing barcodes with AI.{0,140}ID of your account without a name can go to OpenAI\./);
  });

  it('makes no promise that is too large', () => {
    expect(textOf(pages.de)).not.toMatch(/(?:vollständig|komplett|völlig) anonym|nicht zurückverfolg|100 ?%|absolut sicher|keine Roh-Prompts|unbegrenzt/i);
    expect(textOf(pages.en)).not.toMatch(/(?:completely|fully|totally) anonymous|can[’']t be traced|cannot be traced|100 ?%|raw prompts|unlimited/i);
  });

  it('never says that no product names are stored', () => {
    expect(textOf(pages.de)).not.toMatch(/speichert unser Server Produktname/);
    expect(textOf(pages.en)).not.toMatch(/not store the product name/);
  });

  it('has the addresses that the store form links to, and starts there with the steps', () => {
    expect(pages.de).toMatch(/<h2 id="daten-loeschen"[^>]*>7\. Daten löschen<\/h2>/);
    expect(pages.en).toMatch(/<h2 id="delete-data"[^>]*>7\. Deleting Data<\/h2>/);
    expect(textOf(deleting.de)).toMatch(/^7\. Daten löschen So lässt du Daten löschen, .{0,40}von der App Intake \(Anbieter: Tobias Bechtold\).{0,60}Schreib eine E-Mail an support@getintake\.de/);
    expect(textOf(deleting.en)).toMatch(/^7\. Deleting Data How to have data deleted .{0,60}from the app Intake \(provider: Tobias Bechtold\).{0,40}Send an email to support@getintake\.de/);
    for (const html of Object.values(deleting)) expect(count(html, 'ol')).toBe(1);
  });

  it('links Google’s own privacy policy in both languages', () => {
    for (const html of Object.values(pages)) expect(html).toContain('href="https://policies.google.com/privacy"');
  });

  it('has a date', () => {
    expect(textOf(pages.de)).toMatch(/Stand: \p{L}+ \d{4}/u);
    expect(textOf(pages.en)).toMatch(/Last updated: \p{L}+ \d{4}/u);
  });

  it('marks every part that only exists from version 2.9, because earlier versions are still in use', () => {
    const headings = (html: string) => [...html.matchAll(/<h[34][^>]*>([\s\S]*?)<\/h[34]>/g)].map((match) => textOf(match[1]));
    for (const name of ['Fragen an Intake AI', 'Gewicht, Körpermaße, Aktivitäten und Kalorienverbrauch', 'Tipps und „Dein Tag“', 'Zustimmung und Widerruf', 'Auf deinem Handy'])
      expect(headings(pages.de)).toContain(`${name} (ab Version 2.9)`);
    for (const name of ['Questions to Intake AI', 'Weight, body measurements, activities and calories burned', 'Tips and “Your day”', 'Consent and withdrawing it', 'On your phone'])
      expect(headings(pages.en)).toContain(`${name} (from version 2.9)`);
    expect(textOf(sharing.de)).toMatch(/Schätzungen und ab Version 2\.9 auch für Fragen.*Ab Version 2\.9 kannst du Rezepte per Link/);
    expect(textOf(sharing.en)).toMatch(/estimates and, from version 2\.9, also to questions.*From version 2\.9, you can save recipes from links/);
  });

  it('has the same parts in both languages where it is about Intake AI', () => {
    for (const { de, en } of [processed, storage, sharing, deleting]) {
      expect(count(de, 'p') + count(de, 'li')).toBeGreaterThan(0);
      for (const tag of ['p', 'li', 'ul']) expect(count(en, tag)).toBe(count(de, tag));
    }
  });
});
