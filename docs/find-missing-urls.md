# Find the URLs missing from a Shopify migration plan

Imagine importing a perfect redirect map and still leaving a busy landing page behind. The file checks pass because the old URL is absent. A list of pages from Google Search Console gives you an independent list to check against the plan.

[![10 sample pages, 1,000 historical clicks and two addresses absent from all three files.](coverage.png)](https://redirectsift.vercel.app/redirect-coverage?ref=github#sample)

## Run this exercise

All four CSVs describe a fictional store. Run the command from the extracted [portable release](https://github.com/petrvlcek232/redirectsift/releases/tag/v1.3.1) with Node.js 20 or later. To explore the same data visually, [open the interactive example](https://redirectsift.vercel.app/redirect-coverage?ref=github#sample).

```sh
node redirectsift.mjs example/proposed.csv --current example/current.csv --live example/live-pages.csv --pages example/pages.csv --markdown
```

The supplied redirect map has deliberate problems, so the process exits with code 1. The coverage table accounts for all 1,000 clicks in the supplied Pages file.

| Evidence | Pages | Historical clicks | Next action |
| --- | ---: | ---: | --- |
| Unlisted | 2 | 280 | Confirm whether each page stays, moves or retires. |
| Needs review | 2 | 228 | Resolve a loop and a conflicting rule before import. |
| Proposed | 3 | 359 | Inspect the destinations and test the proposed routes. |
| Current rule | 1 | 20 | Test the existing redirect and keep it if it works. |
| Listed live | 2 | 113 | Verify these two pages will retain their addresses. |

## A decision that changes the plan

The first page in [the search export](../example/pages.csv) is `/new-arrivals`. It recorded 248 clicks over the example period. The path is absent from the [proposed redirects](../example/proposed.csv), [existing redirects](../example/current.csv) and [list of working pages](../example/live-pages.csv).

1. Confirm with the store owner how the collection will be handled. For this exercise, assume it will stay at the same path.
2. Make a copy of `example/live-pages.csv` and append `/new-arrivals` as a new line. Save it as `example/confirmed.csv`.
3. Repeat the check with the updated inventory.

```sh
node redirectsift.mjs example/proposed.csv --current example/current.csv --live example/confirmed.csv --pages example/pages.csv --json
```

Now `coverage.breakdown.gap` contains **one page with 32 clicks**. The live group has 361 clicks. You closed the largest gap without creating any redirect. The remaining unlisted page is `/studio`. Investigate it separately. The original loop and overwrite are still present.

## Use your own files

- In the Search Console performance report, choose a representative date range. Export the Pages table. Use the English columns `Top pages` and `Clicks` or create a UTF-8 file with `URL,Clicks`. List each page once. Keep one origin per file or use paths throughout.
- Supply current redirects separately. Use `--live` only for pages confirmed to remain live at the cutover. A mixed crawl can include redirects and dead pages. Filter it to confirmed HTTP 200 pages, keep one origin and check the exact spelling. Search clicks alone do not tell you which pages will remain.
- Verify that the files describe the same site. The comparison uses paths. Parameters, fragments and ambiguous variants require review. The checker only reads local files. It does not sign in to Google or modify a store.
- `--json` includes record numbers and click counts for pages that need attention, ordered by historical clicks. The first page record is 2 because the header counts as 1. All output modes omit raw URLs. Keep the numbers private when appropriate.
- Unlisted pages and search evidence that needs review are advisory by default. `--strict` makes them fail the check. The original redirect checks still apply. Use `--crawl` in a separate run [after the migration](check-a-migration.md).

**Read the counts carefully.** The 280 clicks describe historical visits from search to the two unlisted URLs in this file. They say nothing about future losses or revenue. The [Search Console report export](https://support.google.com/webmasters/answer/12919797?hl=en) may show only 1,000 table rows even when the totals cover more data, and [Google may assign clicks to a canonical URL](https://support.google.com/webmasters/answer/17011259?hl=en). Supplement the list with your sitemap, analytics and known external links. See [Google’s guide to site moves](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes).

Use the [free migration checklist and Excel workbook](https://redirectsift.vercel.app/shopify-migration-checklist?ref=github) to record the owner, decision and test result for each priority page. For a visual review and an editable handoff, [open the browser checker](https://redirectsift.vercel.app/redirect-coverage?ref=github). The CLI is free and works independently.
