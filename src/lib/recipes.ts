import type { ImageMetadata } from 'astro';
import type { Language } from '@/i18n/translations';
import gnocchiTomatoBasilPhoto from '@/assets/recipes/gnocchi-tomato-basil.jpg';

export interface Recipe {
  name: string;
  description: string;
  photo: ImageMetadata;
  photoAlt: string;
  /** For a photo by somebody else. */
  photoCredit?: { text: string; url: string };
  /** As it is written on the page, e.g. "2 Portionen". */
  servings: string;
  servingSize: string;
  prepMinutes: number;
  cookMinutes: number;
  ingredients: Array<{ amount: string; name: string }>;
  steps: string[];
  /** Per serving, in kcal and grams. */
  nutrition: { kcal: number; protein: number; carbs: number; fat: number };
}

/** The nutrition figures with their units, by their names in schema.org. The page and its structured data both use them. */
export const recipeAmounts = ({ nutrition }: Recipe) => ({
  calories: `${nutrition.kcal} kcal`,
  proteinContent: `${nutrition.protein} g`,
  carbohydrateContent: `${nutrition.carbs} g`,
  fatContent: `${nutrition.fat} g`,
});

const GNOCCHI_TOMATO_BASIL = {
  prepMinutes: 5,
  cookMinutes: 15,
  nutrition: { kcal: 585, protein: 19, carbs: 94, fat: 13 },
  photo: gnocchiTomatoBasilPhoto,
};
const GNOCCHI_TOMATO_BASIL_PHOTO_PAGE = 'https://www.pexels.com/photo/homemade-gnocchi-with-tomato-sauce-and-spinach-35569021/';

export const gnocchiTomatoBasil: Record<Language, Recipe> = {
  de: {
    ...GNOCCHI_TOMATO_BASIL,
    name: 'Gnocchi mit Tomaten und Basilikum',
    description: 'Weiche Gnocchi in einer Soße aus geschmorten Kirschtomaten, mit frischem Basilikum und Parmesan: in 20 Minuten auf dem Tisch.',
    photoAlt: 'Gnocchi mit Tomaten, Basilikum und geriebenem Käse in einer weißen Schale, daneben eine Gabel',
    photoCredit: { text: 'Foto: Celia Ferreira, Pexels', url: GNOCCHI_TOMATO_BASIL_PHOTO_PAGE },
    servings: '2 Portionen',
    servingSize: '1 Portion',
    ingredients: [
      { amount: '500 g', name: 'Gnocchi' },
      { amount: '400 g', name: 'Kirschtomaten' },
      { amount: '2', name: 'Knoblauchzehen' },
      { amount: '1 EL', name: 'Olivenöl' },
      { amount: '20 g', name: 'Basilikum' },
      { amount: '40 g', name: 'Parmesan' },
    ],
    steps: [
      'Halbiere die Tomaten und schneide den Knoblauch in dünne Scheiben. Zupfe die Basilikumblätter ab.',
      'Erhitze das Öl in einer großen Pfanne und brate den Knoblauch darin 1 Minute hell an.',
      'Gib die Tomaten dazu und lass sie etwa 10 Minuten schmoren, bis eine Soße entsteht.',
      'Koche die Gnocchi in der Zwischenzeit 2 bis 3 Minuten in Wasser, bis sie oben schwimmen. Gieß sie ab.',
      'Schwenke die Gnocchi mit dem Basilikum in der Soße. Reibe den Parmesan darüber und serviere alles heiß.',
    ],
  },
  en: {
    ...GNOCCHI_TOMATO_BASIL,
    name: 'Gnocchi with tomatoes and basil',
    description: 'Soft gnocchi in a sauce of pan-cooked cherry tomatoes, with fresh basil and Parmesan: on the table in 20 minutes.',
    photoAlt: 'Gnocchi with tomatoes, basil and grated cheese in a white bowl, with a fork beside it',
    photoCredit: { text: 'Photo: Celia Ferreira, Pexels', url: GNOCCHI_TOMATO_BASIL_PHOTO_PAGE },
    servings: '2 servings',
    servingSize: '1 serving',
    ingredients: [
      { amount: '500 g', name: 'gnocchi' },
      { amount: '400 g', name: 'cherry tomatoes' },
      { amount: '2', name: 'garlic cloves' },
      { amount: '1 tbsp', name: 'olive oil' },
      { amount: '20 g', name: 'basil' },
      { amount: '40 g', name: 'Parmesan' },
    ],
    steps: [
      'Halve the tomatoes and thinly slice the garlic. Pick the basil leaves off their stems.',
      'Heat the oil in a large pan and fry the garlic for 1 minute without letting it brown.',
      'Add the tomatoes and let them cook down for about 10 minutes until they form a sauce.',
      'Meanwhile, boil the gnocchi in water for 2 to 3 minutes until they float to the top. Drain them.',
      'Toss the gnocchi and basil in the sauce. Grate the Parmesan over the top and serve hot.',
    ],
  },
};
