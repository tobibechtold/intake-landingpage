---
id: intake-ai-data
title: "How Intake AI protects your data"
short: "From version 2.9: We anonymize your data before it goes to OpenAI: without your name, email address, user ID, or the place and time of your photos. OpenAI never uses it to train its AI."
related:
  - intake-ai-subscription
  - set-up-intake-ai
  - byok-guide
---

**This page applies from version 2.9 of Intake.** Questions to Intake AI, tips and “Your day” don’t exist in earlier versions yet. What applies to those is in the [privacy policy](https://www.getintake.de/en/privacy).

**We anonymize your data before it goes to OpenAI, the company behind ChatGPT:** we don’t send your name, email address, user ID, or the place and time of your photos. So OpenAI doesn’t learn from us who you are, and it **never uses your data to train its AI**. OpenAI can still see what you write or show in photos yourself.

This page is about the features of the Intake AI subscription. With your own access to an AI provider ([API key](/en/help/own-api-key)), your photo and text estimates go straight there from your phone, and that provider’s rules apply.

## What is sent, and what for?

Your question, any attached photos and what the answer needs from your diary, for example:

| You ask | What is sent | What for |
|---|---|---|
| “Which weekday do I eat the most?” | Your average for each weekday | An answer with your numbers |
| “What can I still eat today?” | Some of your foods and recipes | Ideas for today |
| “Why do I only have 450 kcal left?” | What today’s goal is made of, and with the weekly budget also the balance and what you ate on the past days of the week. The plan for those days only if you allow activities. Your goal and the figures for the week can include activity calories, even if you haven’t allowed activities. | An explanation with your numbers |
| “Breakfast as usual” | Your usual breakfast with its nutrition, or up to three meals you often eat then | A suggestion you can log |
| “How was my week?” | Averages for calories, protein and water, days with entries and what went well. For a day also your meals with their foods, water and fasting, for a month what you ate most often. Workouts and weight only if you allow it. | A look back |
| “It was only 100 g of rice” | The entries it’s about, with amount and calories, and later whether you tapped the change | A suggestion to change them |
| A photo or recipe link | The photo, or the recipe from the page | An estimate or a recipe |
| “How has my weight changed?” | Weight figures, only if you allow it | An answer with your numbers |
| “How many calories do I burn on average?” | Your average per day, from activity and at rest, only if you allow it | An answer with your numbers |
| “What exercise should I do?” | Your activities: what, how often, how long and how many calories, only if you allow it | Ideas that suit you |
| “How do I connect Health Connect?” | Nothing from your diary for the answer | An answer from our help pages |

These go along with every question, also about the app:

- your goals for today for calories, protein, carbs, fat, fiber and water, and what is left of the first four. These figures can include activity calories, even if you haven’t allowed activities.
- the date and time of your question, time zone, language, country and units, and the meal you asked from
- up to ten of your notes. If Intake AI needs more of them for the answer, it fetches them.
- which screens your app can open, what it can do and which meals fit an example
- which abilities Intake AI may suggest to you right now, for example recipes from a link: three at most, only their names and only once you have agreed
- up to six earlier questions and answers from the same conversation, also from earlier days, with their time, the diary data sent for them, which suggestions you chose or logged, and what Intake AI read from a nutrition label

If the answer needs it, also your own foods, diary entries, recipes and usual meals with the names of their ingredients, water, fasting or older parts of your conversations that a search on your phone finds. The rest of a long conversation isn’t sent again.

The app works out your habits on your phone. What it draws for a look back, such as the bar for each day, stays there too.

If a question is interrupted, Intake can send it again by itself once when you open the app again on the same day. It doesn’t do that if you stopped it.

If you turn on tips or “Your day”, Intake also sends data without a question: for tips, the figures and foods behind them; for “Your day”, all your notes and some of your foods, recipes and usual meals with the names of their ingredients. With both, the date and time, language, units, your goals and the calories and nutrients left for today go along too.

## Who gets your data, and what is never sent?

Our server passes your request on to OpenAI and nobody else. It never includes your name, email address, user ID, subscription number, your app’s ID or your phone’s internet address. So OpenAI doesn’t learn from us who you are.

Web searches for recipes also run through OpenAI. Our server reads the recipe pages, so the website doesn’t see your phone when that happens. OpenAI gets the name and address of the page and the recipe with its ingredients and preparation or, if none is recognized, text from the page. Intake AI writes the steps from that in its own words, and our server compares them with the page. Nothing more from your diary is sent for this, and our server stores neither the page nor the steps in the process.

What Intake AI read on the page and the finished recipe stay in the conversation on your phone. Both go along again with later questions in the same conversation, as long as they belong to the up to six earlier questions and answers.

**Your phone loads pictures of recipes straight from the website,** even for the list of recipes it found and the preview of a link. The website, or the service where it keeps its pictures, sees your phone’s internet address then, as when you open a page in the browser. Intake sends no cookies or other identifiers. These pictures don’t go to OpenAI.

If you dictate, your phone’s speech recognition turns it into text, for example Apple’s or Google’s.

## What happens to photos?

From version 2.9, Intake removes the place, time and device data from a photo before the app stores or sends it. The original on your phone stays unchanged. Photos from earlier questions aren’t sent again. But what Intake AI read from a nutrition label in them goes along again with later questions in the same conversation.

If there’s a barcode in the photo for a question, your phone reads it itself and looks for the product in your own foods. Only once you send the question does the app look up the number in Intake’s database on our server too, not at Open Food Facts. OpenAI gets the photo, which shows the barcode, and the name, brand and nutrition of the products Intake finds, also without a barcode.

## What is stored where?

| Where | What | How long |
|---|---|---|
| Your phone | Diary, notes, conversations with their photos | Until you delete them |
| Our server | For questions to Intake AI, only a usage record: time, cost, duration and the like, not the content. Exceptions are listed below. | 13 months |
| OpenAI | Request and answer, to detect abuse | Up to 30 days |

OpenAI keeps something longer only if the law requires it or it’s needed to protect OpenAI or others from harm. The usage record is tied to an account without a name, an ID for the app and the subscription number.

We count search words for our food database per day, with language and number of results, without account or device. When Intake AI looks for a product, for example after reading a nutrition label, its name and brand count as search words in the same way. Once a month we delete what is older than 180 days. So a search word is stored for up to about seven months.

Notes and conversations are stored only on your device. They aren’t part of sync, backup or export and don’t move to a new phone. If you delete a meal with a photo there, the photo stays on your phone for another 24 hours for “Undo”. What you log belongs to your diary, which can be stored in your own iCloud or Google account.

If you estimate meals without the new conversations, for example if you agreed to estimates only, or scan a nutrition label outside them, for example in the food search, our server also stores the result: foods, amounts and nutrition, sometimes your words too, but not the photo. We delete it within 24 hours.

When Intake AI reads a nutrition label in a conversation, our server neither stores nor logs the values or the answer. If you scan the label in a form you open there from a suggestion, it doesn’t store the result either. Only the search words are counted, as described above.

If your app version offers “Report answer”, the answer, the reason, your comment and a few technical details such as the app version go to our server only when you tap “Send”. We store the report in the EU without recording who it comes from, use it to check and improve Intake AI and to meet the rules of the app stores, and delete it after 90 days.

Backup copies of our database can still hold deleted data for about another week.

## Is it used to train AI?

No, never. OpenAI may only do that if we allow it, and we haven’t.

## What do you decide?

- **Whether you use it:** You can only ask questions after “Try it out”. That then covers estimates too.
- **Estimates only:** If you haven’t tapped “Try it out”, Intake asks before the first estimate with the subscription whether your photo or text may go through our server to OpenAI, for nutrition labels too. If you tap “Agree”, questions, tips, “Your day” and health data stay off. Without your consent, nothing is estimated through the subscription.
- **Weight, activities and calories burned, tips, “Your day”:** Off at first. Without your permission, we don’t send your activities or calories burned. But activity calories can sometimes be worked out from the week’s figures. What you write about your weight yourself is still sent.
- **Notes and conversations:** View, change and delete notes; delete conversations one by one or all at once, and also a single question with its answer. That deletes them on your phone; at OpenAI, the 30 days above apply.
- **Turning it off:** At any time in the Intake AI settings. “Intake AI assistant” turns off questions, tips and “Your day”. If you agreed to estimates separately, that still applies. Otherwise Intake asks before the next estimate with the subscription. “Withdraw consent” takes back both, for questions and for estimates with the subscription. The switch for the field only shows or hides the field and changes nothing about your consent.

## Why can you feel comfortable using it, and what is better left out?

The app sends what an answer needs and works out the figures from your diary itself. Only what you tap gets logged.

But what you write or show can reveal who you are. So leave out names, addresses, phone numbers, diagnoses, medication and other people, in photos too.

You’ll find all the details in the [privacy policy](https://www.getintake.de/en/privacy). Any other questions? [Write to us](/en/help/contact-support).
