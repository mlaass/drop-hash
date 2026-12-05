// Official test vectors from the DROP technical specification v1.3.0 (privacy.ca.gov, fetched 2026-12-01).
// Source: https://privacy.ca.gov/drop-for-data-brokers/technical-specifications/
// Run: npm test
import { std, sha256b64, hashSingle, hashNDZ, hashNameVIN, uploadFileName } from "../src/drophash.js";

const single = [
  ["name", "Juan Pablo", "juanpablo", "91hIbrbzNeqHs3o81O5yNrXUj7wDd2shvZ6THKi9qz8="],
  ["name", "Martinez", "martinez", "2wRPGbwBNxhShjRczx8GfS2c4cjvs4NJskeWloUNtp8="],
  ["name", "María José", "mariajose", "3VsywV/Fa+hXC9SFqmuszWhThL0Dyf6UelEDdsxJeKY="],
  ["name", "O'Connor", "oconnor", "eg+/30DL65dCm9uI9RLOzSfw1Et+V5hqtXhCO7YZNqw="],
  ["name", "דוד", "דוד", "m4LFnWfqjtywvdjHlgqUPu5+lb3ol9jttbjwG591/JE="],
  ["name", "张", "张", "9WoEn8wj8ev84f3WTLJPQFW8UZrPLpEK451DCDoc7PY="],
  ["dob", "1776-07-04", "17760704", "skXYXxBER6HQTZ3rXSZH1wVGLQ054mS5rbR/bwvzy4I="],
  ["zip", "91790-3771", "91790", "2FPZucR4x7U8KlM+SFAX4LPGhwNz/PIZUCSUdDh0o/s="],
  ["zip", "M1B 1A1", "m1b1a", "n8L9q8mVeT6Xt9/EeUNiTukGDrkbPJ3DvOEx14uElxk="],
  ["zip", "00712345", "71234", "aeNUYKh7Xw5sqpxSbSP9eOHsj6iXewbUyavv89DIuhQ="],
  ["zip", "00300-9999", "300", "mDvWFLta/s5as7YCP3EUfNe2vCMU+dJ690IlQcZVg4k="],
  ["email", "Anna.Smith@Domain.com", "anna.smith@domain.com", "KA18MT/ph6IHYjzT9zwETySDQyvSh87YuoSBpOQtkhE="],
  ["email", "danielle.johnson12@example.com", "danielle.johnson12@example.com", "mKDnDvwF2inxrKcK1hJN2TRkxPfL6kzNNTtU12eH8Bw="],
  ["phone", "+1(415)555-9317", "4155559317", "vGM7y5n+hBXRSEAklhHDPCbysyNgYTmXdMcagGUOY8E="],
  ["phone", "+84(90)123 4567", "4901234567", "ptzVkgbv9DonwvPCHmXmJ2SEOaolSh37z3ZzY/Gmm+U="],
  ["phone", "+354(123)4567", "3541234567", "Btrzydf5K6ALAKKXJGFHSx7u5bDzHC9WlVYtpq1n2rY="],
  ["phone", "+1(212)555-0186 ext. 123", "2125550186", "IEWV38qOhXizX6uXmPYydSfrglkBOIfpSou2bt0lqcc="],
  ["vin", "1HGCM82633A004352", "1hgcm82633a004352", "iNswy1m+0VSt8jAfFrvaiQ1R/0HAbgSwNGkwqo6QBss="],
  ["vin", "7F01C123456", "7f01c123456", null], // published hash has 45 chars (transcription issue) — only check normalisation
  ["maid", "a3f1c2d4-5678-90ab-cdef-1234567890ab", "a3f1c2d4567890abcdef1234567890ab", "250KY6lOgzYUB3EHrkbDCE2kMEZQE69SF38muhoDudI="],
  ["ctvid", "SmartTV_9F8E7D6C", "smarttv9f8e7d6c", "d9fxuTIrKksBXYDlaWsvQbcyUUfCbUx7v78gd+KP+tc="],
];

let fail = 0, pass = 0;
const check = (label, got, want) => {
  if (got === want) pass++;
  else { fail++; console.log(`FAIL ${label}: got ${got} want ${want}`); }
};
for (const [t, input, norm, h] of single) {
  const r = await hashSingle(t, input);
  check(`${t} norm ${input}`, r.normalised, norm);
  if (h) check(`${t} hash ${input}`, r.hash, h);
}
// extra normalisation cases from the rules text
check("name cyrillic", std.name("Щукин-Юрьев"), "shchukinyurev");
check("name special latin", std.name("Øßtergård"), "osstergard");
check("name greek", std.name("Θεόδωρος"), "theodoros");
check("zip all zeros", std.zip("00000"), "0");
check("dob US", std.dob("7/4/1985"), "19850704");

const ndz = await hashNDZ("Danielle", "Johnson", "1985-07-04", "91790");
check("NDZ example", ndz.hash, "PQOfn1RffEKmqMmNAzDKKaoZCwxWbQZkQzPWmQo9REA=");
const nv = await hashNameVIN("Eve", "Genesis", "1HGCM82633A004352");
check("NameVIN example", nv.hash, "rtnDuXIe63jXYQQXW5r07GJ7lSsrib8+46QuKFwkOmk=");
check("filename", uploadFileName("20260312", 4821, "Email", "part01"), "20260312_4821_Email_part01.csv");

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
