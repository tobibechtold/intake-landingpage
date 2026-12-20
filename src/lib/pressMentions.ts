import iphoneTickerLogo from "@/assets/press/image-icon-256-01-small.png";
import iTopnewsLogo from "@/assets/press/cropped-cropped-201504_10_iTN-Logo801.png";
import macweltLogo from "@/assets/press/macwelt-logo.svg";
import androidUserLogo from "@/assets/press/androiduser-logo.svg";
import stadtBremerhavenLogo from "@/assets/press/caschy-logo.svg";
import fragFittyLogo from "@/assets/press/frag-fitty-logo.svg";
import { type Language } from "@/i18n/translations";

export interface PressMention {
  name: string;
  articleTitle: string;
  articleUrl: string;
  logoSrc: string;
  whiteWordmark?: boolean;
  visibleLabel?: string;
  /** Tailwind height classes for the homepage strip. Stacked marks need more than the wordmark default. */
  logoClass?: string;
}

export const PRESS_MENTIONS: PressMention[] = [
  {
    name: "Macwelt",
    articleTitle: 'iPhone-Kalorienzähler "Intake" – mein persönliches Experiment',
    articleUrl:
      "https://www.macwelt.de/article/3108243/iphone-kalorienzahler-intake-mein-personliches-experiment.html",
    logoSrc: macweltLogo.src,
    whiteWordmark: true,
  },
  {
    name: "iPhone-Ticker",
    articleTitle: "Beliebte Kalorien-App Intake: Nährstofftracking und Intervallfasten",
    articleUrl:
      "https://www.iphone-ticker.de/beliebte-kalorien-app-intake-naehrstofftracking-und-intervallfasten-276388",
    logoSrc: iphoneTickerLogo.src,
    visibleLabel: "iPhone-Ticker",
  },
  {
    name: "iTopnews",
    articleTitle: "Intake: Kalorien zählen ohne Abo und Tracking",
    articleUrl:
      "https://www.itopnews.de/2026/03/intake-kalorien-zaehlen-ohne-abo-und-tracking/",
    logoSrc: iTopnewsLogo.src,
    visibleLabel: "iTopnews",
  },
  {
    name: "stadt-bremerhaven.de",
    articleTitle:
      "Intake: Schlanke Alternative zum Foodtracking ohne Gamification und Abonnements",
    articleUrl:
      "https://stadt-bremerhaven.de/intake-schlanke-alternative-zum-foodtracking-ohne-gamification-und-abonnements/",
    logoSrc: stadtBremerhavenLogo.src,
    whiteWordmark: true,
  },
  {
    name: "Android User",
    articleTitle: "Intake: Kalorienzähler, ohne Abo mit optionaler KI",
    articleUrl: "https://www.android-user.de/intake-kalorienzaehler-ohne-abo/",
    logoSrc: androidUserLogo.src,
    logoClass: "h-7 md:h-8",
  },
  {
    name: "Frag Fitty",
    articleTitle: "Kalorien-Tracker ohne Konto: 8 Apps kleiner Entwickler",
    articleUrl: "https://fragfitty.de/artikel/kalorien-tracker-ohne-konto-ohne-abo",
    logoSrc: fragFittyLogo.src,
    whiteWordmark: true,
    logoClass: "h-7 md:h-8",
  },
];

export const getPressMentionLabel = (language: Language, mention: PressMention): string =>
  `${mention.name}: ${mention.articleTitle}`;
