# Burialaid

For funeral homes. Type a family's bill once, see what each burial fund will pay on it, what would change that, and print the claims filled in.

![The plan for a sample family](docs/screenshots/main.png)

Many burial funds stop at a set size of bill. In Wisconsin a funeral bill of $4,500.01 gets nothing from the state, where $4,500.00 gets up to $1,500. Some funds also shrink when another pays. Burialaid works both out before anyone signs.

**Covers** VA and Social Security in every state, and state burial aid in Wisconsin, Indiana, Colorado, Pennsylvania and Massachusetts. For other states it says so and does the federal part.

## Run it

```sh
npm ci
npm run dev          # http://127.0.0.1:5206
```

or `docker compose up --build`. The home page has a sample family that needs no account. `npm run seed` makes a sample workspace you can sign in to and prints its sign-in. Nothing in `.env.example` is needed on your own computer.

| Command | Does |
|---|---|
| `npm test` | Unit and API tests |
| `npm run test:e2e` | Whole journeys in a browser, at 1280 and 360 px, with axe on every page. First time: `npx playwright install chromium`, or set `PW_CHANNEL=chrome` to use your own Chrome |
| `npm run bench` | Measures the engine and writes `docs/BENCHMARK.md` |
| `npm run forms` | Fetches the two blank official forms and checks they are the edition we know |
| `npm run outbox` | Shows emails that were kept because no email account is set |
| `npm run backup` | Copies the database and files safely while running |

## How well it works

Wisconsin's and Indiana's manuals print ten worked examples with a payment. Burialaid gives the agency's answer on **10 of 10**. The simple way, the leaflet's amount up to what is owed, gives it on **7 of 10**. We wrote the rules from those manuals, so this shows we read them correctly, not how a caseworker will decide. Details and limits: [docs/BENCHMARK.md](docs/BENCHMARK.md).

## How it is built

- `src/engine` is the rules and the sums: plain TypeScript, whole cents, no framework. `rules.ts` holds every figure and `sources.ts` its official link and the day we read it.
- `src/product` is what a family's file holds, and the printed papers.
- `src/server` is shared account, workspace and file code. `src/app` and `src/client` are the pages.
- Data is one SQLite file and a folder, both in `DATA_DIR`.

**Official forms.** Wisconsin F-10141 and VA 21P-530EZ are filled in on the agency's own PDF, which is fetched from the agency and checked byte for byte. If the agency changes it, we print a claim sheet with the same answers instead. VA's site can take minutes to send its form, so run `npm run forms` (or `docker compose exec app npm run forms`) once before the first claim. Indiana, Colorado, Pennsylvania and Massachusetts always get a claim sheet, because we could not get their blank forms.

**Private numbers.** Social Security, Medicaid and bank numbers are typed when printing, go into that one PDF, and are not stored or logged. A test searches the whole database for them.

## Keeping it right

Reread each source every quarter, and VA's amounts every October. Change the figure in `rules.ts`, then its `read` date in `sources.ts`. Run `npm test` and `npm run bench`.

To restore a backup, stop the app, put the backup's files into `DATA_DIR`, and start it.

## What it does not do

It does not send claims, decide who qualifies, or give legal advice. It leaves out county funds, state aid outside the five states, FEMA, and crime victim funds. See [docs/PRODUCT.md](docs/PRODUCT.md). `src/app/privacy/page.tsx` and `src/app/terms/page.tsx` are drafts and **need a lawyer's review before launch**.

Data and font licenses: [DATA_LICENSES.md](DATA_LICENSES.md).

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
