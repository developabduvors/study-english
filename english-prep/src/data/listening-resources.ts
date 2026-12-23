/**
 * Free listening sources checked on 2026-12-23. "open" ones carry a public-domain or
 * Creative Commons licence; "free" ones cost nothing but keep their copyright.
 */

export type ResourceKind = "open" | "free" | "official";

export interface ListeningResource {
  name: string;
  url: string;
  kind: ResourceKind;
  licence: string;
  level: string;
  howUz: string;
}

export const LISTENING_RESOURCES: ListeningResource[] = [
  {
    name: "VOA Learning English",
    url: "https://learningenglish.voanews.com",
    kind: "open",
    licence: "Public domain (VOA oʻzi yaratgan matn, MP3 va videolar)",
    level: "A2–B2",
    howUz: "Sekin, oddiy soʻzlar bilan oʻqilgan yangiliklar va darslar, har birining matni bor. Ishda tinglash uchun eng qulayi.",
  },
  {
    name: "Communication Beginnings (Portland State University)",
    url: "https://pdxscholar.library.pdx.edu/pdxopen/18",
    kind: "open",
    licence: "CC BY-NC 4.0",
    level: "A2–B1",
    howUz: "7 boblik ochiq darslik: dialog, intervyu va mashqlar. Kitob va har bir bobning MP3 audiosi bepul yuklab olinadi.",
  },
  {
    name: "Listening & Speaking for Beginning English Language Learners",
    url: "https://lagccoertelc.commons.gc.cuny.edu/listening-and-speaking-2",
    kind: "open",
    licence: "CC BY",
    level: "A2",
    howUz: "Evergreen Valley College darsligi: listening, talaffuz, grammatika va lugʻat. Sahifada boshqa ochiq listening kitoblari ham bor.",
  },
  {
    name: "LibriVox + Project Gutenberg",
    url: "https://librivox.org",
    kind: "open",
    licence: "Public domain",
    level: "B1+",
    howUz: "Klassik kitoblarning audiosi (LibriVox) va matni (gutenberg.org). Qisqa hikoyadan boshla, masalan Oscar Wilde — “The Selfish Giant”.",
  },
  {
    name: "ELLLO",
    url: "https://www.elllo.org",
    kind: "free",
    licence: "Bepul, roʻyxatdan oʻtish shart emas",
    level: "A1–C2",
    howUz: "3000+ qisqa suhbat, turli mamlakat aksentlari, har birida matn va test. IELTS’dagi notanish aksentlarga tayyorlaydi.",
  },
  {
    name: "BBC Learning English — 6 Minute English",
    url: "https://www.bbc.com/learningenglish/features/6-minute-english",
    kind: "free",
    licence: "Bepul",
    level: "B1–B2",
    howUz: "6 daqiqalik epizodlar, matn va lugʻat bilan. Ishda tanaffusda bitta epizod.",
  },
  {
    name: "British Council — IELTS Listening Part 1",
    url: "https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-english-practice-tests/listening/section-1",
    kind: "official",
    licence: "Rasmiy, bepul",
    level: "IELTS",
    howUz: "Haqiqiy imtihon audiosi va savollari. Javoblar keyingi sahifada.",
  },
  {
    name: "IELTS.org — Listening sample test",
    url: "https://demo-ielts.inspera.com/player/?assessmentRunId=131012334&context=exam",
    kind: "official",
    licence: "Rasmiy, bepul",
    level: "IELTS",
    howUz: "Kompyuterdagi imtihonning rasmiy namunasi, toʻliq Listening.",
  },
  {
    name: "IDP IELTS — Listening practice",
    url: "https://ielts.idp.com/prepare/all-test-types/listening/practice-test",
    kind: "official",
    licence: "Rasmiy, bepul",
    level: "IELTS",
    howUz: "Rasmiy mashqlar roʻyxati, har biriga answer key.",
  },
];

export const RESOURCE_GROUPS: { kind: ResourceKind; titleUz: string; noteUz: string }[] = [
  { kind: "open", titleUz: "Ochiq litsenziyali kitob va audio", noteUz: "Erkin yuklab olish va ulashish mumkin (litsenziya shartlari bilan)." },
  { kind: "free", titleUz: "Bepul saytlar", noteUz: "Tekin, lekin mualliflik huquqi saqlanadi — faqat saytning oʻzida tingla." },
  { kind: "official", titleUz: "Rasmiy IELTS mashqlari", noteUz: "Haqiqiy imtihon formatidagi audio." },
];
