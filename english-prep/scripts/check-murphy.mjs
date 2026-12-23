// Validates the Blue Murphy question bank: node scripts/check-murphy.mjs [file.json ...]
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

const DIR = join(import.meta.dirname, "..", "src", "data", "murphy", "questions");
const PER_UNIT = 12;
const FILE_RE = /^units-(\d{3})-(\d{3})\.json$/;
const ID_RE = /^u(\d{3})-(\d{2})$/;
const GAP = "___";

const args = process.argv.slice(2);
const files = args.length > 0 ? args : readdirSync(DIR).filter((f) => FILE_RE.test(f)).map((f) => join(DIR, f));

const errors = [];
const seenIds = new Set();
const seenSentences = new Map();
let total = 0;

const normalise = (s) => s.toLowerCase().replace(/[^a-z0-9_ ]/g, "").replace(/\s+/g, " ").trim();

for (const file of files) {
  const name = basename(file);
  const range = FILE_RE.exec(name);
  if (!range) {
    errors.push(`${name}: file name must be units-XXX-YYY.json`);
    continue;
  }
  const [from, to] = [Number(range[1]), Number(range[2])];
  let items;
  try {
    items = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    errors.push(`${name}: invalid JSON (${error.message})`);
    continue;
  }
  if (!Array.isArray(items)) {
    errors.push(`${name}: root must be an array`);
    continue;
  }
  const perUnit = new Map();
  for (const item of items) {
    total += 1;
    const where = `${name} ${item?.id ?? "?"}`;
    const id = ID_RE.exec(String(item?.id));
    if (!id) errors.push(`${where}: bad id`);
    if (!Number.isInteger(item.unit) || item.unit < from || item.unit > to) errors.push(`${where}: unit out of file range`);
    if (id && Number(id[1]) !== item.unit) errors.push(`${where}: id does not match unit`);
    if (seenIds.has(item.id)) errors.push(`${where}: duplicate id`);
    seenIds.add(item.id);
    perUnit.set(item.unit, (perUnit.get(item.unit) ?? 0) + 1);

    if (typeof item.q !== "string" || item.q.split(GAP).length !== 2) errors.push(`${where}: q must contain exactly one ${GAP}`);
    const options = item.options;
    if (!Array.isArray(options) || options.length < 2 || options.length > 4) errors.push(`${where}: options must have 2-4 items`);
    else {
      if (new Set(options.map((o) => o.trim().toLowerCase())).size !== options.length) errors.push(`${where}: duplicate options`);
      if (!options.includes(item.answer)) errors.push(`${where}: answer not in options`);
    }
    if (typeof item.explainUz !== "string" || item.explainUz.trim().length < 10) errors.push(`${where}: explainUz missing`);

    if (typeof item.q === "string") {
      const key = normalise(item.q);
      if (seenSentences.has(key)) errors.push(`${where}: same sentence as ${seenSentences.get(key)}`);
      seenSentences.set(key, item.id);
    }
  }
  for (let unit = from; unit <= to; unit += 1) {
    const count = perUnit.get(unit) ?? 0;
    if (count !== PER_UNIT) errors.push(`${name}: unit ${unit} has ${count} questions (need ${PER_UNIT})`);
  }
}

if (errors.length > 0) {
  console.error(errors.join("\n"));
  console.error(`\n${errors.length} problem(s) in ${total} questions.`);
  process.exit(1);
}
console.log(`OK: ${total} questions in ${files.length} file(s).`);
