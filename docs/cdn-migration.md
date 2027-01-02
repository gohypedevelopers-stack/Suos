SUOS CDN migration implementation report — 31 December 2026

Implemented locally. Production deployment and database updates have **not** been performed. The application can use the CDN immediately after an approved deployment, without first rewriting stored records.

Public delivery settings are now:

```dotenv
NEXT_PUBLIC_CDN_URL=https://cdn.suosindia.com
R2_PUBLIC_URL=https://cdn.suosindia.com
```

The local `.env`, tracked `.env.example`, Docker build arguments, and Compose configuration are updated. The production host's environment still needs these two values at deployment. `NEXT_PUBLIC_CDN_URL` must be present **when building**, as well as consistent with the runtime environment. Restarting an old image with a different public variable is insufficient.

The architecture uses PostgreSQL/Prisma for product and CMS data, R2's S3 API for signed uploads, and Next.js image optimization for images. Product, category, collection and banner media primarily store object keys. CMS JSON and browser-persisted cart/wishlist/recently viewed items can contain complete URLs.

`lib/media-url.ts` now resolves object keys and normalizes only the exact legacy R2 origin and SUOS CDN origin to the configured delivery origin. It preserves path, query-string and fragment bytes, including encoded slashes, duplicate parameters and version strings. It leaves local assets, local development uploads, blob previews, data URLs and unrelated hosts unchanged. Recursive CMS normalization occurs on reads; it does not save records. Both hostnames remain allowed by `next/image`.

Server data helpers supply CDN URLs to product cards, galleries/zoom, related products, collections, categories, inventory and search. CMS normalization covers navigation, lookbook, editorial sections, images and videos. Render-time conversion also covers saved carts, checkout images, wishlists, recently viewed items and editable admin previews. The merchant feed and sitemap use the same resolver. Future R2 upload responses and the banner media library return CDN URLs; the signed S3 upload request, bucket, credentials, object naming and local development upload fallback are unchanged.

No design, styling, sizing, quality, animation, authentication, payment or checkout business logic was changed. Changes inside checkout are limited to its image source. DNS, email settings, Cloudflare settings, R2 objects and the old public URL were not modified. Existing image formats, qualities, device sizes and `minimumCacheTTL: 2678400` are preserved. No one-year caching policy was added.

Files changed or added:

| Purpose | Files |
| --- | --- |
| Central media URL conversion | `lib/media-url.ts` |
| Public media configuration | `.env` (private/untracked), `.env.example`, `next.config.ts`, `Dockerfile`, `compose.yaml` |
| Server media resolution | `lib/server/dal/products.ts`, `lib/server/dal/collections.ts`, `lib/server/dal/categories.ts`, `lib/server/dal/inventory.ts`, `lib/server/dal/search.ts`, `lib/server/dal/banners.ts`, `lib/server/dal/site-content.ts` |
| Upload responses and media library | `app/api/uploads/presign/route.ts`, `lib/server/services/banners.ts` |
| Feed and sitemap | `app/api/feed/google-merchant/route.ts`, `app/sitemap.ts` |
| Shared media rendering | `components/SoundVideo.tsx`, `components/home/BannerMedia.tsx` |
| Admin previews | `components/admin-dashboard/banner-editor.tsx`, `components/admin-dashboard/banner-media-preview.tsx`, `components/admin-dashboard/content-manager.tsx` |
| Browser-persisted media | `components/cart/CartSidebar.tsx`, `components/cart/CheckoutPage.tsx`, `components/cart/ShoppingBagPage.tsx`, `components/wishlist/WishlistSidebar.tsx`, `app/wishlist/page.tsx`, `components/product/RecentlyViewed.tsx` |
| Migration and verification tools | `scripts/cdn-migration.ts`, `scripts/lib/cdn-migration-transform.ts`, `scripts/media-url.test.ts`, `scripts/verify-cdn.ts`, `package.json` |
| Exclude private backup/test artifacts from Git, Docker, lint and TypeScript | `.gitignore`, `.dockerignore`, `eslint.config.mjs`, `tsconfig.json` |
| Report | `docs/cdn-migration.md` |

Database inspection and backup:

| Table | Rows inspected | Media fields needing migration |
| --- | ---: | ---: |
| `product_images` | 124 | 0 |
| `categories` | 5 | 0 |
| `collections` | 3 | 0 |
| `products` | 28 | 0 |
| `banners` | 12 | 0 |
| `site_content` | 9 | 3 |

The three proposed changes are `site_content.value` for keys **`shopPage`**, **`navigation`**, and **`homeCustomSections`**. Only matching media URL origins inside those JSON documents change. A read-only search of other public text/JSON/array columns found no additional legacy-origin references. Object keys and unrelated content remain unchanged.

The full custom-format PostgreSQL backup is stored privately at:

```text
.cdn-migration/database-2026-12-31T12-31-51-902Z.dump
```

Size: 364,085,569 bytes (approximately 347 MiB). `pg_restore --list` successfully read the archive; its adjacent `.dump.json` records the SHA-256 checksum and database identity. This verifies archive readability, **not a full restore rehearsal**. The backup excludes database ownership and ACL commands; restore into a deliberately chosen database with appropriate existing roles. Do not commit or serve the backup. `.cdn-migration/` is excluded from Git and Docker build context.

The reviewed before/after plan is in `.cdn-migration/dry-run.json`. No database records have been updated. The tool defaults to read-only mode and uses a fixed table/column allowlist, exact-origin matching, database identity and backup checksum validation, a backup-age limit of 24 hours, transactional writes, lock/statement timeouts, collision checks, and a before/after reversal journal. Conditional updates abort the transaction if a record has changed since it was read; rollback likewise refuses to overwrite later edits. The transform's collision handling has a regression test. Apply/rollback transactions have not been exercised against production.

Run the tools from a full project checkout with dependencies installed; they are not bundled in the standalone app image. Reproduce the read-only checks:

```sh
npm run test:media
npm run typecheck
npm run lint
npm run build
npm run cdn:verify
npm run cdn:migrate -- --dry-run
```

Take a fresh backup when the existing one is more than 24 hours old:

```sh
npm run cdn:migrate -- --dry-run --backup
```

The backup command uses PostgreSQL 18 tools at their standard Windows installation path, or `pg_dump`/`pg_restore` on PATH elsewhere. Set `PG_BIN` for another installation. It uses the same Next.js development environment-file precedence as the local site. Confirm that `DATABASE_URL` targets the intended database before running it. The identity check requires permission to read `pg_control_system()`; it fails closed if access is unavailable.

Only after explicit approval of the refreshed dry-run plan:

```sh
npm run cdn:migrate -- --apply --approved --backup-file=.cdn-migration/database-2026-12-31T12-31-51-902Z.dump
```

Do not run that command without approval. Recheck the dry run immediately beforehand; if its scope changes, review the new plan. Successful execution prints the precise reversal-journal path. No Prisma schema migration is needed for this change.

Verification results:

| Check | Result and scope |
| --- | --- |
| TypeScript | Passed `npm run typecheck`; production build type checking also passed. |
| URL/migration regression tests | 6 passed: exact path/query preservation, host-boundary matching, local uploads, nested CMS data, environment-based rollback, JSON role-map alignment and collision refusal. |
| Production build | Passed locally using the installed Next.js version. The existing middleware-to-proxy deprecation warning remains. Docker image construction itself was not run. |
| Repository lint | 28 errors and 34 warnings. A comparison against the original Git revision found **zero new findings**, matched by file, rule and severity. Existing lint debt was left outside this migration. New utility/migration/verification files and the shared admin preview pass targeted ESLint. |
| CDN responses | Product, collection, banner, CMS image and WebM video samples returned HTTP 200 and `CF-Cache-Status: HIT` on repeated GETs. Video byte-range request returned HTTP 206/HIT. |
| Backward compatibility | Representative old R2 URL still returns HTTP 200. Next.js image optimizer accepts and serves the CDN image (HTTP 200). |
| Desktop/mobile rendering | Headless Chrome at 1440×1000 and 390×844: home, shop and representative product routes returned 200, with no horizontal overflow, no broken visible images and no visible legacy image sources. Screenshots inspected for desktop/mobile product views. |
| Video playback | Active desktop and mobile hero videos loaded from the CDN, reached readyState 4, had no media error, and advanced playback time. Hidden responsive variants remained paused. |
| Gallery zoom | Fullscreen product gallery opened and its image decoded on both viewports. |
| Cart / checkout | Size selection and add-to-cart produced a saved cart item. Replacing its saved image URL with the old R2 URL still rendered checkout images through the CDN. Checkout returned 200 on both viewports. |
| Upload protection | Unauthenticated upload-presign request returned 401. Signing, authorization and upload logic were preserved by source review. An authenticated upload was not performed. |

Browser tests blocked write requests to avoid analytics/cart/order writes to the connected production database. This mock caused the expected “unexpected response” error for a server action; therefore the checks establish **presentation and local cart behavior**, not successful server cart synchronization or payment completion. No order was placed. Private evidence is retained in `.cdn-migration/browser-results.json`, `.cdn-migration/cdn-checks.json`, `.cdn-migration/build.log`, `.cdn-migration/lint-current.json`, `.cdn-migration/lint-baseline.json`, and the desktop/mobile PNG files.

Pending acceptance and deployment:

1. Obtain explicit approval before updating the three production CMS records. This optional data cleanup is not required for CDN rendering.
2. With an authorized admin session on staging, upload a new test image/video, confirm that the signed PUT still uses R2's S3 API and that the returned preview URL uses the CDN, then verify the preview. Test real cart synchronization and checkout using an approved test environment/payment mode. No authentication or payment settings have been changed to enable these tests.
3. Obtain separate deployment approval. Set both public media environment values on the production host without changing other environment settings. Build the app image with those values and retain the previous image for rollback. Deploy only the app service using the project's existing deployment process; no schema, bucket or DNS changes are needed.
4. After deployment, repeat `cdn:verify`, inspect the live home/shop/product/collection pages on desktop/mobile, verify admin previews, and check production image/video responses. Keep the old R2 public endpoint enabled.

Rollback instructions:

For media-delivery rollback, keep this compatibility implementation and both allowed hostnames. Set **both** `NEXT_PUBLIC_CDN_URL` and `R2_PUBLIC_URL` to `https://pub-37131dddd8a34110bc9502c1574eb713.r2.dev`, rebuild, and redeploy only after approval. The utility maps both known delivery origins to that configured origin, so even CDN URLs saved after migration continue to resolve through R2. No object reupload or DNS change is necessary. A rebuild is mandatory for the browser-side environment setting.

If database changes were approved and applied, take a fresh verified backup and reverse only the journaled fields:

```sh
npm run cdn:migrate -- --rollback=.cdn-migration/apply-TIMESTAMP.json --approved --backup-file=.cdn-migration/FRESH-BACKUP.dump
```

Use the actual journal and backup paths. This requires approval and fails if a migrated field has since been edited. Review such conflicts manually instead of forcing an overwrite. Prefer this targeted rollback over restoring the entire database, which could discard unrelated orders or edits. A full restore should only be planned separately after assessing those consequences. Reverting all application code is also a separate approved deployment; retain compatibility for newly saved CDN URLs if selecting an older image.
