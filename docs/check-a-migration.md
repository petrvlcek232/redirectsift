# How to spot a Shopify redirect that lands on the wrong product

A redirect sends `/shirt` to `/products/linen-shirt`. The first HTTP response is 301, the final one is 200, and there is only one hop. The signed-off map says `/products/oat-shirt`.

A status-code filter would miss this. In this example you can reproduce the mismatch and verify a correction using three small text files. All the data is fictional. RedirectSift makes no requests to a store.

[Watch the 38-second walkthrough](https://redirectsift.vercel.app/demo?ref=github) · [Run the same example in a browser](https://redirectsift.vercel.app/redirect-map-checker?ref=github#sample)

## 1. Keep the approved destinations intact

[approved.csv](../example/approved.csv) holds eight decisions, one per old URL. The two column names are `Redirect from` and `Redirect to`. Keep a dated, read-only copy of this file before going live. When a measurement disagrees, check with the person who approved the destination. Changing the plan to make the check pass hides mistakes.

## 2. Compare the first measurement

[all-redirects.csv](../example/all-redirects.csv) has seven observations using a subset of the English Screaming Frog All Redirects headings. You can compare the files in the browser or extract the [portable release](https://github.com/petrvlcek232/redirectsift/releases/tag/v1.2.0) and run this command with Node.js 20 or later.

```sh
node redirectsift.mjs example/approved.csv --crawl example/all-redirects.csv
```

Expect exit code 1. Keep the rows in their original order. Record numbers count the header as record 1.

| Record | Old path | Finding | Check next |
| ---: | --- | --- | --- |
| 2 | `/summer` | Matched | Inspect the collection content. |
| 3 | `/shirt` | Wrong page | Confirm the intended product and correct its rule if needed. |
| 4 | `/lookbook` | Failed | The final page returned 404. Restore the page or agree on a new target. |
| 5 | `/gifts` | Review | Check the two-hop route and whether the first rule can point to the final page. |
| 6 | `/journal` | Review | The first response is temporary. Check whether this move is permanent. |
| 7 | `/visit` | Review | A noindex flag may be intentional. Check the publishing decision. |
| 8 | `/missing` | No result | There is no matching measurement. Check the crawl input before assuming a 404. |
| 9 | `/guide` | Matched | One permanent 308 response also satisfies this check. |

## 3. Check a second measurement against the same plan

[recrawl.csv](../example/recrawl.csv) represents the same migration after corrections. The plan stays the same.

```sh
node redirectsift.mjs example/approved.csv --crawl example/recrawl.csv --strict --markdown
```

All eight rows match. Exit code 0 means the supplied evidence met the checks. It does not confirm the pages are relevant, indexed or still live. Recheck key pages on the store before signing off.

## Apply it to a store you manage

- Export the current redirects as a backup before the import. Check [Shopify’s redirect rules](https://help.shopify.com/en/manual/online-store/menus-and-links/url-redirect).
- For a site you are allowed to test, use the [Screaming Frog migration guide](https://www.screamingfrog.co.uk/seo-spider/tutorials/audit-redirects/) to get a fresh **All Redirects** export for the approved source URLs. Do not use a report limited to chains.
- The minimum required headings are `Address`, `Final Address`, `Status Code 1`, `Final Status Code` and `Number of Redirects`. Include the loop, temporary redirect, redirect type and indexability columns to catch more exceptions. Missing optional columns limit what can be assessed.
- Use full HTTP(S) addresses in the report. Relative paths in the plan use the only source origin in the crawl by default. For changes of domain or protocol, specify the origins or put full URLs in the plan. Exact path, query and trailing slash differences matter. Fragments require manual review.
- Keep raw URLs, query strings, client files and reports out of public repositories. The CLI prints counts or issues with record numbers, omitting paths. To work with the URLs directly, [compare the two files locally in a browser](https://redirectsift.vercel.app/redirect-map-checker?ref=github).

```sh
node redirectsift.mjs approved.csv --crawl actual.csv --from https://old.example --to https://new.example --strict
```

This is an independent example. The fixtures are synthetic and use reserved example addresses. Do not import them into Shopify or send them to a live crawler.
