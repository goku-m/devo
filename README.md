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
thumbnail: /images/devotions/my-new-devotion.svg
alt: A description of the thumbnail image
featured: false
---

Write the devotion here in Markdown.
```

Add the matching SVG thumbnail to `public/images/devotions` and a 1200 × 630 JPEG named `<slug>-share.jpg` for social link previews. Set `featured: true` to make an entry the large featured devotion on the home page.

## Commands

```sh
npm install
npm run dev
npm run build
npm run test:calendar
```

The homepage calendar calculates the current day in the browser using UTC. It refreshes on page load, at midnight, and when a visitor returns to a suspended tab. Devotions already included in a deployment become available on their dates without a daily rebuild; adding or changing Markdown content still requires deployment. The old `/calendar/` page redirects to the homepage, which is also the destination of the calendar icon on devotion pages.

The calendar covers December 2026 for testing and January through December 2027 for launch, configured in `src/lib/calendar.ts`. All thirteen months can be browsed. It follows the current month within this range, defaults to December 2026 before testing starts, and stays on December 2027 afterward. Devotions within this range appear in the calendar, and future devotions stay locked until their dates. The six existing devotions are dated December 1-6, 2026 in their original order.

`npm run test:calendar` builds the production pages and checks prelaunch behavior, the full 2027 calendar, date changes, scheduled devotions, year rollover, tab restoration, and archive browsing in headless Chrome. It uses the standard Windows Chrome installation by default; set `CHROME_PATH` to use a different Chrome or Chromium executable.
