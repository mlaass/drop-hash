// drop-hash (by DelistKit) — implementation of the DROP (California Delete Request and Opt-out Platform)
// identifier standardisation + hashing rules, technical specification v1.3.0 (2026-11-19).
// Works in browsers and Node >= 20 (WebCrypto). Nothing leaves the machine.
// Not affiliated with CalPrivacy. Not legal advice. MIT licence.

const GREEK = { "α": "a", "β": "v", "γ": "g", "δ": "d", "ε": "e", "ζ": "z", "η": "i", "θ": "th", "ι": "i", "κ": "k", "λ": "l", "μ": "m", "ν": "n", "ξ": "x", "ο": "o", "π": "p", "ρ": "r", "σ": "s", "ς": "s", "τ": "t", "υ": "y", "φ": "f", "χ": "ch", "ψ": "ps", "ω": "o", "ά": "a", "έ": "e", "ί": "i", "ή": "i", "ύ": "y", "ό": "o", "ώ": "o", "ϊ": "i", "ΐ": "i", "ϋ": "y", "ΰ": "y" };
const CYRILLIC = { "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "yo", "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "kh", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "shch", "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya", "є": "e", "і": "i", "ї": "i", "ґ": "g", "ў": "u", "ѐ": "e", "ђ": "dj", "ѓ": "gj", "ѕ": "dz", "ј": "j", "љ": "lj", "њ": "nj", "ћ": "c", "ќ": "kj", "ѝ": "i", "џ": "dzh", "ғ": "gh", "ҕ": "gh", "җ": "zh", "ҙ": "z", "қ": "q", "ҝ": "g", "ҟ": "q", "ҡ": "q", "ң": "ng", "ҥ": "ng", "ҧ": "p", "ҩ": "h", "ҫ": "s", "ҭ": "t", "ү": "u", "ұ": "u", "ҳ": "h", "ҵ": "ts", "ҷ": "j", "ҹ": "ch", "һ": "h", "ҽ": "ch", "ҿ": "ch", "ӂ": "zh", "ӄ": "k", "ӆ": "l", "ӈ": "ng", "ӊ": "ng", "ӌ": "ch", "ӎ": "m", "ӑ": "a", "ӓ": "a", "ӕ": "ae", "ӗ": "e", "ә": "a", "ӛ": "a", "ӝ": "zh", "ӟ": "z", "ӡ": "dz", "ӣ": "i", "ӥ": "i", "ӧ": "o", "ө": "o", "ӫ": "o", "ӭ": "e", "ӯ": "u", "ӱ": "u", "ӳ": "u", "ӵ": "ch", "ӷ": "gh", "ӹ": "y", "ӻ": "gh", "ӽ": "kh", "ӿ": "kh", "ԥ": "p", "ԧ": "sh", "ԩ": "ng", "ԫ": "dzzh", "ԭ": "dch", "ԯ": "l" };
const SPECIAL_LATIN = { "ß": "ss", "æ": "ae", "œ": "oe", "ø": "o", "ð": "d", "þ": "th", "ł": "l", "đ": "d", "ħ": "h", "ŋ": "n", "ı": "i", "ĳ": "ij", "ŀ": "l", "ĸ": "q", "ŧ": "t", "ƒ": "f", "ƙ": "k", "ƴ": "y", "ǝ": "e", "ǥ": "g", "ǿ": "o", "ɓ": "b", "ɔ": "o", "ɖ": "d", "ɗ": "d", "ə": "a", "ɛ": "e", "ɨ": "i", "ɲ": "n", "ʉ": "u", "ʊ": "u", "ʋ": "v" };
const MAP = { ...GREEK, ...CYRILLIC, ...SPECIAL_LATIN };

export const std = {
  email: (v) => String(v).replace(/\s+/gu, "").toLowerCase(),
  phone: (v) => {
    let s = String(v).replace(/\s*(?:ext\.?|extension|x|#)\s*\d+\s*$/iu, "");
    s = s.replace(/\D/gu, "");
    return s.length > 10 ? s.slice(-10) : s;
  },
  maid: (v) => String(v).replace(/[^0-9a-f]/giu, "").toLowerCase(),
  ctvid: (v) => String(v).replace(/[^0-9a-z]/giu, "").toLowerCase(),
  vin: (v) => String(v).replace(/[^0-9a-z]/giu, "").toLowerCase(),
  name: (v) => {
    let s = String(v).normalize("NFKC").replace(/[\p{Cc}\p{Cf}]/gu, "").toLowerCase();
    let out = "";
    for (const ch of s) {
      if (ch in MAP) { out += MAP[ch]; continue; }
      // accented Latin -> plain ASCII (only when the base letter is Latin a-z)
      const base = ch.normalize("NFD").replace(/\p{M}/gu, "");
      out += /^[a-z]+$/u.test(base) && base !== ch ? base : ch;
    }
    return out.replace(/[^\p{L}\p{Nd}]/gu, "");
  },
  dob: (v) => {
    const s = String(v).trim();
    let m;
    if ((m = s.match(/^(\d{4})\D?(\d{1,2})\D?(\d{1,2})$/u))) return m[1] + m[2].padStart(2, "0") + m[3].padStart(2, "0");
    if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/u))) return m[3] + m[1].padStart(2, "0") + m[2].padStart(2, "0"); // US MM/DD/YYYY
    throw new Error(`Unrecognised date of birth: ${s} (use YYYY-MM-DD or MM/DD/YYYY)`);
  },
  zip: (v) => {
    let s = String(v).trim();
    if (/^\d{5}[-+]\d{4}$/u.test(s)) s = s.slice(0, 5);
    s = s.replace(/[^0-9a-z]/giu, "").toLowerCase();
    s = s.replace(/^0+/u, "");
    if (s === "" && /0/u.test(String(v))) s = "0";
    return s.slice(0, 5);
  },
};

const subtle = globalThis.crypto.subtle;
function b64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
export async function sha256b64(s) {
  return b64(await subtle.digest("SHA-256", new TextEncoder().encode(s)));
}

export async function hashSingle(type, value) {
  const f = std[type];
  if (!f) throw new Error(`Unknown type ${type}`);
  const n = f(value);
  return { normalised: n, hash: await sha256b64(n) };
}

// NDZ = FirstName + LastName + DOB + ZIP ; NameVIN = FirstName + LastName + VIN
export async function hashNDZ(first, last, dob, zip) {
  const parts = [std.name(first), std.name(last), std.dob(dob), std.zip(zip)];
  const hs = await Promise.all(parts.map(sha256b64));
  return { normalised: parts, partHashes: hs, hash: await sha256b64(hs.join("")) };
}
export async function hashNameVIN(first, last, vin) {
  const parts = [std.name(first), std.name(last), std.vin(vin)];
  const hs = await Promise.all(parts.map(sha256b64));
  return { normalised: parts, partHashes: hs, hash: await sha256b64(hs.join("")) };
}

// Upload file name: <YYYYMMDD>_<DataBrokerId>_<DataType>[_<Suffix>].csv
export const DATA_TYPES = ["NDZ", "Email", "Phone", "MAID", "NameVIN", "CTVID"];
export function uploadFileName(dateYYYYMMDD, brokerId, dataType, suffix = "") {
  if (!/^\d{8}$/u.test(dateYYYYMMDD)) throw new Error("date must be YYYYMMDD");
  if (!/^\d+$/u.test(String(brokerId))) throw new Error("broker id must be digits");
  if (!DATA_TYPES.includes(dataType)) throw new Error(`data type must be one of ${DATA_TYPES.join(", ")}`);
  if (suffix && !/^[A-Za-z0-9]{1,10}$/u.test(suffix)) throw new Error("suffix: 1-10 alphanumeric characters");
  return `${dateYYYYMMDD}_${brokerId}_${dataType}${suffix ? "_" + suffix : ""}.csv`;
}
