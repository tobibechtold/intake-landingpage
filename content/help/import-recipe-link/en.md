---
id: import-recipe-link
title: "Recipe from a link"
short: "From version 2.9: Send Intake AI a link and get the recipe with ingredients and nutrition, ready to save. You need the Intake AI subscription for this, your own API key isn’t enough."
related:
  - create-recipe
  - ask-intake-ai
  - log-recipe
steps:
  - text: "In your browser, copy the address of the recipe page."
    android:
      image: ./assets/en/android/1.webp
      alt: "Browser with the recipe page “Gnocchi with tomatoes and basil” and its photo. The address bar with getintake.de is highlighted at the top."
    ios:
      image: ./assets/en/ios/1.webp
      alt: "Browser with the recipe page “Gnocchi with tomatoes and basil” and its photo. The address bar with getintake.de is highlighted at the top."
  - text: "Open Intake AI, paste the address and send it."
    android:
      text: "Open Intake AI, paste the address and tap the paper plane on the right."
      image: ./assets/en/android/2.webp
      alt: "Text field with the address of a recipe page and the paper plane for sending on the right."
    ios:
      text: "Open Intake AI, paste the address and tap the arrow."
      image: ./assets/en/ios/2.webp
      alt: "Text field with the address of a recipe page and the arrow for sending on the right."
  - text: "Check ingredients, portions and nutrition in the preview. If something isn’t right, tap the pencil at the bottom left."
    android:
      image: ./assets/en/android/3.webp
      alt: "Preview of “Gnocchi with tomatoes and basil” with a photo, 585 kcal per portion and 2 portions. The list of ingredients with grams and calories is highlighted, the preparation is below it."
    ios:
      image: ./assets/en/ios/3.webp
      alt: "Preview of “Gnocchi with tomatoes and basil” with a photo, 585 kcal per portion and 2 portions. The list of ingredients with grams and calories is highlighted, the preparation is below it."
  - text: "Tap “Save”. The recipe goes into your library."
    android:
      image: ./assets/en/android/4.webp
      alt: "End of the preview with the link to getintake.de, the pencil on the left and “Save” highlighted next to it."
    ios:
      image: ./assets/en/ios/4.webp
      alt: "End of the preview with the link to getintake.de, the pencil on the left and “Save” highlighted next to it."
---

## Share straight from the browser

You can also share the page without copying the address.

### On iPhone

1. In the browser, tap “Share” and choose Intake.
2. Wait for the confirmation “Sent to Intake”.
3. Open Intake. The link is already in the text field.
4. Tap the arrow to get the recipe preview.

### On Android

1. In the browser, tap “Share” and choose Intake.
2. Intake opens and sends the link right away. The recipe preview comes as the answer.

## What gets saved

Intake takes over ingredients, amounts, portions and nutrition. For the ingredients, it looks for matching foods in your library first, then in the database. If nothing matches, Intake AI estimates the values and the ingredient is marked as an estimate.

The preparation is included too: Intake AI writes it in short steps and in its own words. Order, times and temperatures come from the page. If Intake AI doesn’t find any steps there, it doesn’t make them up. The link then takes you to the preparation.

When you save, the steps go into the recipe’s notes, where you can change them. Below them is the link to the page as the source. If you share the recipe, notes and preparation go along.

If the page has a photo, you see it in the preview, and when you save, it becomes your recipe’s photo. You can remove or replace it before and after that. If you took one yourself, yours stays. If you share the recipe, the photo from the web is left out.

Your phone loads the photo straight from the website. What the site sees then is explained in [How Intake AI protects your data](/en/help/intake-ai-data).

## Times and temperatures

Ask “How long does it need in the oven?”, for example. Intake AI tells you the time and temperature as they are on the page. If it doesn’t find anything clear there, it says so and doesn’t guess.

## If a page can’t be read

Intake AI then tells you so and asks for a screenshot or the text. For Instagram and TikTok, it’s best to send a screenshot that shows the ingredients right away.

## Without a link

- **Photo or text:** take a photo of a recipe, for example from a cookbook, or send the text. If it includes the preparation, you get the steps too.
- **Have it create one:** write “Give me a recipe for potato soup”, for example. You get ingredients with amounts, portions and the preparation.
- **Let it search:** write “Find me a lentil curry”, for example. You get up to three recipes as a list with title, website and, if there is one, a picture. Tap one to get the preview. The list stays in the conversation, so you can still look at the others.
