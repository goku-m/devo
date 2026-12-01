# Spirit Army

Daily devotional blog built with Astro. The home page lists all Markdown devotions, and each entry is rendered at `/devotions/<filename>`.

## Add a devotion

Create a new file in `src/content/devotions`, for example `my-new-devotion.md`:

```md
---
title: A New Devotion
description: A short summary shown on the home page.
date: 2026-12-01
reading: John 3:16
thumbnail: /images/devotions/my-new-devotion.svg
alt: A description of the thumbnail image
featured: false
---

Write the devotion here in Markdown.
```

Add the matching SVG thumbnail to `public/images/devotions` and a PNG copy with the same name (1200 × 800 pixels) for social link previews. Set `featured: true` to make an entry the large featured devotion on the home page.

## Commands

```sh
npm install
npm run dev
npm run build
```
