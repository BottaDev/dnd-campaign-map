// What the validator says of a portrait's file (`portrait` in data/characters.json and data/npcs.json; docs/portraits.md): advice,
// never an error — the page draws whatever it is given, and the symbol or the letters when it cannot.
// The size is read from the file's first bytes (RIFF › WEBP › VP8, VP8L or VP8X): no library.
const MIN_SIDE = 256, MAX_BYTES = 40 * 1024;

// { width, height } of a WebP, or null when it is not one.
function webpSize(b) {
  if (b.length < 30 || b.toString("latin1", 0, 4) !== "RIFF" || b.toString("latin1", 8, 12) !== "WEBP") return null;
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  if (kind === "VP8L" && b[20] === 0x2f) { const n = b.readUInt32LE(21); return { width: 1 + (n & 0x3fff), height: 1 + ((n >>> 14) & 0x3fff) }; }
  if (kind === "VP8 " && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a) return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  return null;
}

// `bytes` = the file; `credit` = the record's `portraitCredit`.
function portraitIssues(bytes, credit) {
  const out = [], size = webpSize(bytes);
  if (!size) out.push("is not a WebP image");
  else {
    if (size.width !== size.height) out.push(`is ${size.width} × ${size.height}: it is shown in a circle, so make it square`);
    if (Math.min(size.width, size.height) < MIN_SIDE) out.push(`is ${size.width} × ${size.height}: under ${MIN_SIDE} px a side it looks blurred`);
  }
  if (bytes.length > MAX_BYTES) out.push(`weighs ${Math.round(bytes.length / 1024)} KB: keep it under ${MAX_BYTES / 1024} KB`);
  if (!String(credit || "").trim()) out.push("has no portraitCredit: say who made it and under which licence");
  return out;
}

module.exports = { webpSize, portraitIssues, MIN_SIDE, MAX_BYTES };
