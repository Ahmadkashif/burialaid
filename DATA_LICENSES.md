# Data and licenses

No government data file is kept in this folder. The rules in `src/engine/rules.ts` are short tables we wrote ourselves after reading the official text. `src/engine/sources.ts` names each source, its link, its edition and the day we read it.

| What | Where from | Terms |
|---|---|---|
| VA and Social Security rules | va.gov and the Code of Federal Regulations on govinfo.gov | Works of the United States government, not under copyright in the US (17 U.S.C. 105) |
| Wisconsin, Indiana, Colorado, Pennsylvania and Massachusetts rules | The state pages, manuals, acts and regulations listed in `sources.ts`. Pennsylvania and Massachusetts regulations were read at Cornell's Legal Information Institute | We copied figures and facts, not text |
| Blank forms F-10141 and 21P-530EZ | Fetched by `npm run forms`, or on first print, from dhs.wisconsin.gov and va.gov into `FORMS_DIR` | Published for applicants to fill in. Not kept in this folder |
| Brygada 1918 | `src/fonts/brygada-1918-OFL.txt` | SIL Open Font License 1.1 |
| Atkinson Hyperlegible Next | `src/fonts/atkinson-hyperlegible-next-OFL.txt` | SIL Open Font License 1.1 |
| Sample families | Made up by us. Phones 555-0100 to 555-0199, email at example.com | Ours |

Code libraries and their licenses are in `package-lock.json`.
