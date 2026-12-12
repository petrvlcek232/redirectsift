# RedirectSift

Check a Shopify redirect CSV before it changes a store. This small command-line tool compares proposed rules with your current export and an optional set of live pages. It reads local files, prints row numbers and never uses your Shopify credentials.

[Try the browser version with a sample migration](https://redirectsift.vercel.app/?ref=github#sample) · [CSV format guide](https://redirectsift.vercel.app/guide) · [Shopify's URL redirect rules](https://help.shopify.com/en/manual/online-store/menus-and-links/url-redirect)

## A three-file example

A stockist already has `/outlet → /collections/sale`. The migration file adds `/outlet → /collections/last-chance`. Each CSV looks fine on its own. Imported together, the new rule can replace the existing destination. The checker holds that row for review.

Use Node.js 20 or later.

```sh
git clone https://github.com/petrvlcek232/redirectsift.git
cd redirectsift
npm ci --ignore-scripts
npm test
node cli.mjs example/proposed.csv --current example/current.csv --live example/live-pages.csv
```

The example intentionally exits with code 1. Its 18 records include five blocked rules, two requiring review, two skips, one chain and eight direct routes.

## Check your own migration

```sh
node cli.mjs proposed.csv --current existing.csv --live live-pages.csv --json > review.json
```

- **Proposed** is a UTF-8 CSV or TSV with `Redirect from` and `Redirect to`. Two headerless columns starting with paths also work.
- **Current** is an optional unmodified Shopify URL redirect export.
- **Live** is an optional one-store inventory. Supply one path per line or a CSV with a URL or Address column. Filter it to final, working pages yourself. The tool uses only the path.
- **Limits** are 100,000 rows and 16 MiB per file. Keep connected chains together.

Exit code 0 means no blocked or uncertain rows. Code 1 means something needs attention. Add `--strict` to fail on duplicate or chained rules as well. Code 2 means invalid input. JSON output contains row numbers and reasons, with no store paths, so you can keep client URLs out of routine build logs.

## What gets checked

- Loops and paths leading into them
- Duplicate rules and different targets for one source
- Existing destinations that would be replaced
- Existing redirects that would gain a new hop
- Common reserved Shopify sources, collection filters, query strings and unsafe path variants
- Live sources and destinations missing from the supplied inventory

This is conservative static analysis. It cannot verify current HTTP responses, content relevance, locale rules or whether Shopify will accept a given file. Treat each proposed match as a decision for a human. Test your URLs before and after the migration.

## Need a clean export?

The [browser checker](https://redirectsift.vercel.app/?ref=github) has a row editor, a free sample and small-file exports. The optional [offline editions](https://redirectsift.vercel.app/?ref=github#pricing) add larger exports and client reporting for US businesses. This repository contains the free MIT-licensed command-line checker only. No subscription or account is required for it.

Maintained by GEO Tracker AI. Independent of Shopify. Please use synthetic examples for bug reports. Never include a client CSV or tokens in public issues.
