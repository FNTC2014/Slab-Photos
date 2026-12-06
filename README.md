# Slab Plates

An Android app that turns photos of graded coins into square plates: obverse and reverse side by side with the certificate underneath, in true colour.

- Finds, crops and straightens each coin and the certificate automatically, turning each coin upright by matching its design against Canadian coin types from 1858 to 1967
- Reads ICCS and PCGS labels on the phone (no account, no cost, works offline)
- Batch mode for a whole session of photos
- Saves plates to **Pictures/Slab Plates**, named to sort by date, denomination, grade, comment and certificate

## Install

Open the [latest release](../../releases/latest) on your phone, download `SlabPlates.apk` and open it. Android will ask once to allow installs from your browser or files app.

## Build

Every push to `main` builds a signed APK with GitHub Actions and publishes it as a release. The page itself lives in `src/` and is built into `www/` by `npm run build`.

## Nummaria link

Slab Plates works with the Nummaria app (`com.fntc2014.nummaria`).

- **In:** Nummaria shares a coin's photos (`SEND` / `SEND_MULTIPLE`, `image/*`) with `EXTRA_TEXT` set to JSON (`source: "nummaria"`, `coinId`, `stockNo`, `name`, `price`, and `photos[]` roles in `EXTRA_STREAM` order). Photos go to the obverse, reverse and certificate slots by role, the price is prefilled, and the eBay SKU is the stock number. A banner shows "From Nummaria". Shares from other apps (the Gallery) have no JSON: 1 to 3 photos open like "Add photos", 4 or more start a batch.
- **Back:** after a successful (not "Check") eBay listing of such a coin, Slab Plates opens `nummaria://listed?coin=&stock=&item=&price=&title=` in Nummaria only (`ACTION_VIEW`, data only, no intent type), and the listing panel gets a "Back to Nummaria" button. If Nummaria isn't installed, nothing changes.
- **Plate on the way back:** both returns (automatic and the button) also carry the finished plate, rendered at full size as a JPEG (0.92). `ShareIn.openNummaria({ url, image? })` takes `image` as base64 JPEG (no `data:` prefix), writes it to `cache/shareout/plate.jpg` (overwritten), and attaches it as `EXTRA_STREAM` (FileProvider `com.fntc2014.slabplates.fileprovider`) with `ClipData.newRawUri("plate", uri)` and `FLAG_GRANT_READ_URI_PERMISSION`. If the plate can't be made (no photos), the intent is the plain link as before. The listing note shows "Sending to Nummaria…" while it renders.

The parsing and link building are in `src/sharein.js` (tested in `test/sharein.test.mjs`); the Android side is `ShareInPlugin.java`. In the browser/artifact build the link does nothing.
