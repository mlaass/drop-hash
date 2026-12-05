# drop-hash

Normalise and hash consumer identifiers the way California's **DROP** (Delete Request and Opt-out Platform) expects, and
match a downloaded DROP list against your own records, on your own machine. Zero dependencies, Node 20+ or any modern
browser (WebCrypto).

Implements the identifier standardisation and hashing rules of the DROP technical specification **v1.3.0** (2026-11-19).
`npm test` runs all **49 official test vectors** from that specification and they pass.

Not affiliated with CalPrivacy. Not legal advice.

## Why this exists

From 2026 registered data brokers have to download DROP deletion lists, match them against the data they hold and report a
status for every item. The list contains SHA-256 hashes, so a match only happens if your normalisation is byte-for-byte the
same as the state's. The rules have traps that are easy to get wrong:

- **Phone:** strip extensions (`ext. 123`, `x123`, `#123`) *before* removing non-digits, then keep the last 10 digits.
  `+354(123)4567` becomes `3541234567`, not a 7-digit number.
- **ZIP:** ZIP+4 is cut to five digits, leading zeros are dropped (`00712345` → `71234`), Canadian postcodes keep letters
  (`M1B 1A1` → `m1b1a`), and an all-zero ZIP becomes `0`.
- **Names:** NFKC, lowercase, accents removed for Latin letters, Greek and Cyrillic transliterated (`Щукин-Юрьев` →
  `shchukinyurev`), but Hebrew and Chinese kept as they are; punctuation and spaces removed (`O'Connor` → `oconnor`).
- **Composite keys (NDZ, NameVIN):** each part is hashed first, the Base64 hashes are concatenated and hashed again. Hashing
  the concatenated plain text gives a different value.
- **Encoding:** Base64 of the raw SHA-256 digest, not hex.

## Install

```sh
npm install @mlaass/drop-hash
npx -p @mlaass/drop-hash drop-match --help
```

## Use it as a library

```js
import { hashSingle, hashNDZ, hashNameVIN, uploadFileName } from "@mlaass/drop-hash";

await hashSingle("email", " Anna.Smith@Domain.com ");
// { normalised: "anna.smith@domain.com", hash: "KA18MT/ph6IHYjzT9zwETySDQyvSh87YuoSBpOQtkhE=" }

await hashSingle("phone", "+1(212)555-0186 ext. 123");   // normalised "2125550186"
await hashNDZ("Danielle", "Johnson", "1985-07-04", "91790");
// hash "PQOfn1RffEKmqMmNAzDKKaoZCwxWbQZkQzPWmQo9REA=" (the spec's NDZ example)

uploadFileName("20260312", 4821, "Email", "part01");     // "20260312_4821_Email_part01.csv"
```

Types: `email`, `phone`, `maid`, `ctvid`, `vin`, `name`, `dob`, `zip`. Dates of birth accept `YYYY-MM-DD` and US `MM/DD/YYYY`.

## Match a DROP list (CLI)

```sh
node bin/drop-match.mjs match --type Email --list examples/20261201_0000_Email_list.csv \
     --records examples/customers.csv --col email --key-col customer_id --broker 0000 --out ./out
```

NDZ: `--first-col --last-col --dob-col --zip-col`. NameVIN: `--first-col --last-col --vin-col`.

Output in `--out`:

- `matches.csv`: the work items you hold data for, with your own record keys, to feed into your deletion workflow.
- `<date>_<broker>_<Type>_unmatched.csv`: status 5 (not found) for every unmatched item, ready to upload.
- `<date>_<broker>_<Type>_matched_TEMPLATE.csv`: status 3 pre-filled for matches. Change to 2 or 4 where they apply, drop
  `_TEMPLATE` from the name and upload only after the deletion has actually run.

The files in `examples/` are synthetic (spec example values and made-up records). Never commit real consumer data.

## Test

```sh
npm test
```

Test vectors are transcribed from the
[DROP technical specifications](https://privacy.ca.gov/drop-for-data-brokers/technical-specifications/) page (fetched
2026-12-01). One published VIN vector (`7F01C123456`) has a 45-character hash in the published document, so only its
normalisation is checked. If CalPrivacy publishes a new spec version, re-check the vectors before relying on this code.

## Check a value without code

There is a free in-browser checker (nothing is uploaded) at
[delistkit.com](https://delistkit.com/?utm_source=github-own&utm_medium=content&utm_campaign=003-drop-kit). The same site
offers a paid fixed-price review of a broker's DROP workflow, if you want a second pair of eyes.

## Licence

MIT. Made by Top Focus Labs (Top Focus LLC), the team behind DelistKit.
