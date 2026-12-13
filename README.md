# RedirectSift

Check Shopify redirect maps before import, find missing paths in **Google Search Console** exports and compare the plan with **Screaming Frog All Redirects** exports after launch. This local command-line utility flags loops, accidental replacements and wrong final URLs. It uses no store credentials and makes no live requests.

[Try it in a browser](https://redirectsift.vercel.app/?ref=github#sample) · [Download the CLI](https://github.com/petrvlcek232/redirectsift/releases/tag/v1.3.1) · [CSV format guide](https://redirectsift.vercel.app/guide?ref=github)

[![A single 301 can end in HTTP 200 on the wrong product. Watch the sample migration.](docs/comparison.jpg)](https://redirectsift.vercel.app/demo?ref=github)

**Why compare URLs?** The plan says `/shirt` should go to `/products/oat-shirt`. The crawl shows `/products/linen-shirt`, which still returns 200. [Follow the worked example](docs/check-a-migration.md) or [compare the sample now](https://redirectsift.vercel.app/redirect-map-checker?ref=github#sample).

**Moving from WooCommerce?** Two colors can agree on one Shopify product while the original `/shop/` path still blocks the redirect. Get [three sample CSVs and the ID-to-SKU walkthrough](docs/woocommerce-to-shopify-redirects.md) or [run the example](https://redirectsift.vercel.app/woocommerce-to-shopify-redirects?ref=github#sku-example).

## Review a migration with an agent

The [Shopify SEO redirect audit skill](skills/shopify-seo-redirect-audit/SKILL.md) includes the same portable checker as release 1.3.1. It reports record numbers and decision counts, prioritizes unresolved pages by historical clicks, and checks whether each planned redirect reached the correct final URL. Read the instructions and script before installing.

```sh
npx skills add https://github.com/petrvlcek232/redirectsift --skill shopify-seo-redirect-audit
```

Choose the agent and scope that fit your project. You can also copy the [skill folder](https://github.com/petrvlcek232/redirectsift/tree/main/skills/shopify-seo-redirect-audit) and run `node scripts/redirectsift.mjs --help` inside it. The checker only needs Node.js 20+ and the local files. The agent you use has its own data handling rules. Use synthetic data when evaluating it.

Try this request in a checkout of this repository.

> Use $shopify-seo-redirect-audit with the proposed map, current rules, live pages and Pages export in `example/`. Show the two gaps with the most historical clicks. Separate them from rules that already exist but need a decision. Leave all files unchanged.

Check the result against the [worked example](docs/find-missing-urls.md). For row editing and printable client reports, open the [browser example](https://redirectsift.vercel.app/redirect-coverage?ref=github#sample).

## Run the release without installing dependencies

Download the [portable command-line checker](https://github.com/petrvlcek232/redirectsift/releases/tag/v1.3.1), extract the archive and run the following command in its directory. You need Node.js 20 or later. The package includes the parser and seven fictional CSVs.

```sh
node redirectsift.mjs example/proposed.csv --current example/current.csv --live example/live-pages.csv --markdown
```

The exercise deliberately reports issues and exits with status 1. Check the **Would overwrite** entry against the two source files. You can also try the [interactive sample project](https://redirectsift.vercel.app/?ref=github#sample) in a browser or [get the two-column CSV template](https://redirectsift.vercel.app/shopify-redirect-template?ref=github).

## Find gaps that a redirect CSV cannot show you

```sh
node redirectsift.mjs example/proposed.csv --current example/current.csv --live example/live-pages.csv --pages example/pages.csv --markdown
```

Two pages with **280 of 1,000 historical clicks** are missing from the example map, existing rules and live list. One can stay where it is. [Follow the exercise](docs/find-missing-urls.md) or [review the sample in your browser](https://redirectsift.vercel.app/redirect-coverage?ref=github#sample).

Use an English Pages export with `Top pages` and `Clicks`. The checker groups historical clicks by evidence and flags missing pages for review. This is a prioritization aid. It cannot predict traffic losses. `--strict` also fails for unlisted or uncertain search pages. Use `--json` for record numbers.

## Compare the approved map with the crawl

```sh
node redirectsift.mjs example/approved.csv --crawl example/all-redirects.csv
node redirectsift.mjs example/approved.csv --crawl example/recrawl.csv --strict --markdown
```

The first file gives two matches out of eight, with one wrong page, one failure, three rows to review and one missing observation. The second fixture shows a corrected result with eight matches. Both use the same plan. The files illustrate the English export format.

- The checker looks for a single permanent HTTP 301 or 308 to the exact expected URL and a final 200. It also checks issues flagged by the report. Confirm page content separately.
- `--from https://old.example` and `--to https://new.example` supply origins for paths during a domain change. The [worked example](docs/check-a-migration.md) explains the columns.
- `--json` includes counts and issue record numbers. `--markdown` gives a table of counts. These reports omit raw URLs.
- A missed match exits with code 1. `--strict` also fails on extra observations or invalid starting URLs. Invalid files or options exit with code 2.
- Run the pre-import and after-launch checks separately. `--crawl` cannot be combined with `--current`, `--live` or `--pages`.

[![Output from both sample crawls. Two of eight redirects match initially and all eight match after correction.](docs/terminal.png)](docs/check-a-migration.md)

## Install as a local command

To use `redirectsift` from a project folder with Node.js 20 or later, install the tagged GitHub archive. This is optional. The portable ZIP works independently. Use a new directory if your current project has its own JavaScript dependencies.

```sh
npm install --ignore-scripts --no-save https://github.com/petrvlcek232/redirectsift/archive/refs/tags/v1.3.1.tar.gz
npx --no-install redirectsift --help
npx --no-install redirectsift proposed.csv --current current.csv --pages pages.csv --markdown
```

Replace the three paths with your files. For regular use in a team project, pin a reviewed version in your dependency manifest and lockfile. Treat input files and reports as confidential.

## Run from the source repository

A stockist already has `/outlet → /collections/sale`. The migration file adds `/outlet → /collections/last-chance`. Each CSV looks fine on its own. Imported together, the new rule can replace the existing destination. The checker holds that row for review.

To run the tests and inspect the source, use Node.js 20 or later.

```sh
git clone https://github.com/petrvlcek232/redirectsift.git
cd redirectsift
npm ci --ignore-scripts
npm test
node cli.mjs example/proposed.csv --current example/current.csv --live example/live-pages.csv
```

The example intentionally exits with code 1. Its 18 records include five blocked rules, two requiring review, two skips, one chain and eight direct routes.

## Check your own files before import

```sh
node cli.mjs proposed.csv --current existing.csv --live live-pages.csv --json > review.json
```

- **Proposed** is a UTF-8 CSV or TSV with `Redirect from` and `Redirect to`. Two headerless columns starting with paths also work.
- **Current** is an optional unmodified Shopify URL redirect export.
- **Live inventory** is optional. Use `--live` for one store at a time. Supply a list of paths or a CSV with a single `Address` or `URL` column. Use paths throughout, or absolute URLs with the same scheme, host and port. Leave out parameters and fragments. Include only confirmed final pages. If the file contains `Status Code`, `HTTP Status` or `HTTP Status Code`, every row must be 200. A destination that differs by case, encoding, `.html` or a trailing slash needs a manual check.
- **Limits** are 100,000 rows and 16 MiB per file. Keep connected chains together.

Exit code 0 means no blocked or uncertain rows. Code 1 means something needs attention. Add `--strict` to fail on duplicate or chained rules as well. Code 2 means invalid input. JSON output contains row numbers and reasons, with no store paths, so you can keep client URLs out of routine build logs.

## Include a summary in a project handoff

The markdown option writes counts by issue and omits the input URLs and filenames. Use it for an internal review note. Review the counts before sharing. The exit code still reflects the check result.

```sh
node cli.mjs proposed.csv --current existing.csv --markdown > migration-notes.md
```

## What gets checked

- Loops and paths leading into them
- Duplicate rules and different targets for one source
- Existing destinations that would be replaced
- Existing redirects that would gain a new hop
- Common reserved Shopify sources, collection filters, query strings, possible wildcards and unsafe path variants
- Live sources and destinations missing from the supplied inventory
- Similar-looking destinations whose spelling differs from the verified live path

This is conservative static analysis. It cannot verify current HTTP responses, content relevance, locale rules or whether Shopify will accept a given file. Treat each proposed match as a decision for a human. Test your URLs before and after the migration. See [Shopify’s redirect rules](https://help.shopify.com/en/manual/online-store/menus-and-links/url-redirect).

## Need a clean export?

The [browser checker](https://redirectsift.vercel.app/?ref=github) has a row editor, a free sample and small-file exports. For US businesses, the [offline editions](https://redirectsift.vercel.app/pricing?ref=github) add full-size exports and client reporting. Solo is $49 for one person. Agency is $149 for up to five at one firm. Each price is a single purchase of version 1. This repository contains the free MIT-licensed command-line checker only. No subscription or account is required for it.

Maintained by GEO Tracker AI. Independent of Shopify, Google and Screaming Frog. Please use synthetic examples for bug reports. Never include a client CSV or tokens in public issues.
