# WooCommerce to Shopify redirects with product IDs and SKUs

A catalog match answers which product replaced an old item. A redirect check answers whether Shopify can route the old path to that product. For the fictional store below, the first check produces two paths and the second leaves only one candidate.

[![A shirt starts with a reserved path. A weekender bag has a candidate redirect.](woocommerce.png)](https://redirectsift.vercel.app/woocommerce-to-shopify-redirects?ref=github#sku-example)

[Run the example in a browser](https://redirectsift.vercel.app/woocommerce-to-shopify-redirects?ref=github#sku-example). Click **Check 2 redirects** to see Shopify's reserved-prefix rule applied. All three original CSVs are in [example/woocommerce](../example/woocommerce).

## A store that changed both platform and product names

| Old product | Evidence | Decision |
|---|---|---|
| Linen shirt | Two colors map to the same Shopify handle. The real old path begins with `/shop/`. | Hold for routing review. Shopify reserves this prefix. |
| Weekender bag | SKU `0007` leads to the active `canvas-bag` product. | Check `/gear/weekender/` on the new storefront. If it is broken, confirm the destination works. |
| Cup | Both sizes used to share one page. Small and large now have different product URLs. | Choose a single relevant destination for the old page. The matcher cannot choose for you. |
| Vase | Product 130 has a SKU but no permalink in the supplied WordPress list. | Recover the original URL before considering a rule. |
| Socks | The path already matches the new Shopify path. | Check the live page. No redirect is proposed. |
| Lamp | The matching Shopify product is a draft. | Verify availability before adding a rule. |

## Get the three inputs

1. **[WooCommerce products](../example/woocommerce/woo-products.csv).** Use Products → All Products → Export. Keep English headers `ID`, `Type`, `SKU`, `Published` and `Parent`. Export complete product families, including all variations. A parent can be referenced by its SKU or an ID such as `id:120`. For variable products the matcher uses published children’s SKUs. A partial export can hide a split.
2. **[WordPress permalinks](../example/woocommerce/wordpress-urls.csv).** Use one row per published simple or parent product in the original store. Join the original WordPress ID to the WooCommerce product ID. A path guessed from the product name can omit a category, custom base, language prefix or earlier slug.
3. **[Shopify products](../example/woocommerce/shopify-products.csv).** Keep SKU values as text. Leading zeros, punctuation and case matter. Use `URL handle` and `SKU` for each variant, plus `Status` and `Published on online store` when available. Legacy `Handle` and `Variant SKU` work too.

An authorized site administrator with WP-CLI can list product permalinks on the original WordPress site. The following command writes CSV to standard output. Save the result privately.

```sh
wp post list --post_type=product --post_status=publish --fields=ID,url --format=csv
```

Check the header, number of products, origin and a few representative paths. If the site has already moved, obtain a verified inventory from before the change. To avoid handling customer data, use the two-column CSV instead of a site backup. Never commit a real store export to a public repository.

## Check the matched paths locally

The [browser matcher](https://redirectsift.vercel.app/woocommerce-to-shopify-redirects?ref=github) handles the three input files. The open source command below checks the **resulting two-column map**. Run it from a checkout of this repository with dependencies installed.

```sh
node cli.mjs example/woocommerce/matched.csv --markdown
```

The [matched file](../example/woocommerce/matched.csv) deliberately includes the shirt. Expected result is exit code 1, one ready path and one hold for the reserved source. Review exceptions separately. Use the original rule export to check overwrites, compare a live-page inventory and [look for missing pages](find-missing-urls.md) before signing off.

For real projects, confirm the old URLs return 404 on the destination store and check target availability. Review collection, category, localized and parameter-based URLs individually. After launch, [compare a crawl to the approved plan](check-a-migration.md). An HTTP 200 on the wrong page is still a mismatch.

## References

The [WooCommerce CSV exporter](https://woocommerce.com/document/product-csv-importer-exporter/) and its [implementation](https://github.com/woocommerce/woocommerce/blob/trunk/plugins/woocommerce/includes/export/class-wc-product-csv-exporter.php) describe the source records. See [WP-CLI post list](https://developer.wordpress.org/cli/commands/post/list/) for output options and the [URL field implementation](https://github.com/wp-cli/entity-command/blob/main/src/Post_Command.php) for permalink generation. Use [Shopify's product CSV documentation](https://help.shopify.com/en/manual/products/import-export/using-csv) and [redirect restrictions](https://help.shopify.com/en/manual/online-store/menus-and-links/url-redirect) before importing. The examples here are synthetic and use no customer store.
