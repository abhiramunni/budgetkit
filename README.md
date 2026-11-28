# BudgetKit — Your Month in Rupees

A single-file web app that turns monthly budgeting into something you will
actually keep doing: split the month into envelopes, log each spend in ten
seconds, and always know the one number that matters — what you can safely
spend today.

Live: **https://abhiramunni.github.io/budgetkit/**

## What it does

- **Safe-to-spend dial** — money left divided by days left (today included).
  On 28 Nov 2026 with the sample month: ₹8,160 left, 3 days left, ₹2,720 a day.
- **Pay-day countdown** — live ticking countdown to the next salary day
  (default the 1st), with the budget resetting that morning.
- **Six envelopes** — Food & groceries, Travel, Fun & outings, Bills &
  utilities, Shopping, Health & self. Each shows spent vs limit, a progress
  bar and a pace verdict (under pace / over pace / over budget) measured
  against how much of the month has gone by.
- **Spend log** — add a spend (amount, envelope, note, date, paid-by) in ten
  seconds; grouped by date, newest first, with one-tap delete.
- **Daily chart** — canvas bars for the last 14 days against the daily
  budget line (₹1,000 a day on the sample budget).
- **No-spend streak** — consecutive zero-spend days, counted from the log.
- **Bills due** — fixed costs (rent, Wi-Fi, mobile, electricity, gas) with
  paid toggles. Rent sits outside the spending budget on purpose.
- **What-if simulator** — slide "cut ₹X a day" and see what it saves by
  month-end and in a year (₹150/day → ₹450 this month, ₹54,750 a year).
- **Six plain-language guides** — 50/30/20, envelopes not willpower, pay
  yourself first, the 24-hour rule, track for 30 days, when breaking the
  budget is OK.
- **Settings** — income, spending budget and pay day; changing the budget
  scales the envelopes proportionally so they still add up.
- **Copy summary, remove samples, two-tap erase-all** — everything is stored
  in localStorage on your device only. Nothing is uploaded anywhere.

## Sample data (November 2026)

The app ships with a clearly marked sample month so every feature is visible
immediately: 23 spends totalling **₹21,840** of a **₹30,000** budget on
**₹45,000** income (Food ₹6,420, Travel ₹2,980, Fun ₹3,150, Bills ₹5,840,
Shopping ₹2,150, Health ₹1,300). Use **Remove sample data** to start empty;
your own entries are never touched by it.

## How the numbers work

- **Safe to spend** = (budget − spent so far) ÷ days left in the month,
  today included, rounded down.
- **Pace** = spent ÷ limit vs days elapsed ÷ days in month. Over pace only
  when the envelope is emptying more than 7 points faster than the month.
- **Month rollover** — when the calendar month turns, last month is archived
  as a one-line summary and the log starts empty. Envelopes and settings carry
  over.

## Files

- `index.html` — the whole app (one file; the two photos are
  `budgetkit-hero.webp` and `budgetkit-flatlay.webp` in the repo root).
- `qa-test.js` — 101 headless jsdom assertions (run `node qa-test.js`).

## Notes

- Sample figures are examples, not financial advice. Envelope limits are
  yours to change.
- No backend, no signup, no tracking. Works offline once loaded.
- Built as a single self-contained HTML file; photos are AI-generated
  warm-editorial images (golden-hour desk, rupee flat-lay).
