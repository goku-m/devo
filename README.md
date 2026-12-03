# Spirit Army

Daily devotional blog built with Astro. The home page lists all Markdown devotions, and each entry is rendered at `/devotions/<filename>`.

## Add a devotion

Create a new file in `src/content/devotions`, for example `my-new-devotion.md`:

```md
---
title: A New Devotion
description: A short summary shown on the home page.
date: 2027-01-01
reading: John 3:16
scripture: "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life."
scriptureVersion: KJV
thumbnail: /images/devotions/my-new-devotion.jpg
alt: A description of the thumbnail image
featured: false
---

Write the devotion here in Markdown.

## Reflection

Where can you make room for the Holy Spirit today?

## Prayer

Holy Spirit, guide my thoughts and steps today. Amen.
```

`scripture` is the verse text displayed in a blockquote below the devotion title and description. `scriptureVersion` defaults to `KJV`. If the verse text is omitted, only the `reading` reference appears in the date and scripture panel. Each devotion page shows its own scripture.

Add a `## Reflection` or `### Reflection` section before Prayer. The text in `## Prayer` or `### Prayer` also appears over the devotion image. Keep the prayer to a short, plain-text paragraph. Editing the Prayer section updates both places.

Add one JPG image to `public/images/devotions` and point `thumbnail` at it. The original image appears in the calendar and devotion page. The build generates a separate 1200 × 630 JPG with a dark overlay, the transparent dove logo, title, and date for each devotion's social link preview. The homepage preview uses the site title and a daily devotions label in place of a date. Preview URLs change when the image or displayed text changes. Use clear JPGs at least 500 pixels wide; larger images give sharper previews. No SVG, PNG, or separate share copy is needed.

The favicon source is `public/favicon.svg`. After changing it, run `npm run generate:icons` to refresh the PNG and ICO fallbacks used by link cards and browsers.

## Commands

```sh
npm install
npm run dev
npm run build
npm run test:calendar
```

The homepage calendar calculates the current day in the browser using UTC. It refreshes on page load, at midnight, and when a visitor returns to a suspended tab. Devotions already included in a deployment become available on their dates without a daily rebuild; adding or changing Markdown content still requires deployment. The old `/calendar/` page redirects to the homepage, which is also the destination of the calendar icon on devotion pages.

The calendar covers December 2026 for testing and January through December 2027 for launch, configured in `src/lib/calendar.ts`. All thirteen months can be browsed. It follows the current month within this range, defaults to December 2026 before testing starts, and stays on December 2027 afterward. Devotions within this range appear in the calendar, and future devotions stay locked until their dates. The six existing devotions are dated December 1-6, 2026 in their original order.

`npm run test:calendar` builds the production pages and checks prelaunch behavior, the full 2027 calendar, date changes, scheduled devotions, year rollover, tab restoration, archive browsing, short mobile screens, six-week months, wrapped preview titles, and enlarged text in headless Chrome. It uses the standard Windows Chrome installation by default; set `CHROME_PATH` to use a different Chrome or Chromium executable.

On mobile, date rows shrink to fit the space above the footer without growing beyond their normal size. Preview titles and descriptions use at most two lines. When a small screen or enlarged text still needs more room, only the calendar area scrolls; dates and the Read more link remain reachable.
