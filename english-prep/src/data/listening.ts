import type { SpokenLine } from "@/lib/speech";
import { numberToWords, ordinalSuffix, ordinalWords, pickRandom } from "@/lib/text";

// ---------- Map labelling ----------

export type MapFill = "road" | "water" | "tree" | "building" | "field";

export type MapShape =
  | { kind: "rect"; x: number; y: number; w: number; h: number; fill: MapFill; label?: string; vertical?: boolean; labelX?: number }
  | { kind: "ellipse"; cx: number; cy: number; rx: number; ry: number; fill: MapFill; label?: string }
  | { kind: "here"; x: number; y: number; label: string };

export interface MapSlot {
  letter: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MapQuestion {
  place: string;
  answer: string;
}

export interface MapTask {
  id: string;
  title: string;
  instructionUz: string;
  shapes: MapShape[];
  slots: MapSlot[];
  lines: SpokenLine[];
  questions: MapQuestion[];
}

export const MAP_TASKS: MapTask[] = [
  {
    id: "map-park",
    title: "Riverside Park",
    instructionUz: "Gid park haqida gapiradi. Har bir joy xaritadagi qaysi harf (A–H) ekanini tanla.",
    shapes: [
      { kind: "rect", x: 190, y: 70, w: 20, h: 230, fill: "road" },
      { kind: "ellipse", cx: 200, cy: 38, rx: 95, ry: 30, fill: "water", label: "Lake" },
      { kind: "ellipse", cx: 318, cy: 62, rx: 12, ry: 12, fill: "tree" },
      { kind: "ellipse", cx: 345, cy: 66, rx: 12, ry: 12, fill: "tree" },
      { kind: "ellipse", cx: 372, cy: 62, rx: 12, ry: 12, fill: "tree" },
      { kind: "here", x: 200, y: 288, label: "Main entrance" },
    ],
    slots: [
      { letter: "A", x: 125, y: 232, w: 55, h: 34 },
      { letter: "B", x: 220, y: 232, w: 55, h: 34 },
      { letter: "C", x: 125, y: 140, w: 55, h: 34 },
      { letter: "D", x: 220, y: 140, w: 55, h: 34 },
      { letter: "E", x: 35, y: 52, w: 55, h: 34 },
      { letter: "F", x: 300, y: 100, w: 55, h: 34 },
      { letter: "G", x: 20, y: 150, w: 55, h: 34 },
      { letter: "H", x: 338, y: 8, w: 55, h: 34 },
    ],
    lines: [
      { text: "Good morning, everyone, and welcome to Riverside Park. I'll quickly explain where everything is." },
      { text: "We're standing at the main entrance, at the bottom of the map." },
      { text: "Immediately on your left as you come in, you'll see the bike hire. You can rent a bike there for the whole day." },
      { text: "The building on your right, opposite the bike hire, is the ticket office, so you don't need to go there now." },
      { text: "Now, walk straight up the main path. Halfway along, on the right-hand side, there's the café. It's famous for its cakes." },
      { text: "On the other side of the path, opposite the café, there used to be a gift shop. But the gift shop has moved, and that building is now the toilets." },
      { text: "So where is the gift shop now? It's right next to the lake, on the left side." },
      { text: "And for the children, the playground is in the top right corner of the park, behind the trees." },
      { text: "Please meet back here at the entrance at four o'clock. Enjoy your day!" },
    ],
    questions: [
      { place: "Bike hire", answer: "A" },
      { place: "Café", answer: "D" },
      { place: "Toilets", answer: "C" },
      { place: "Gift shop", answer: "E" },
      { place: "Playground", answer: "H" },
    ],
  },
  {
    id: "map-town",
    title: "Town centre",
    instructionUz: "Odam shahar markazidagi yoʻlni tushuntiradi. Har bir bino qaysi harf ekanini tanla. Diqqat: chalgʻituvchi soʻzlar bor!",
    shapes: [
      { kind: "rect", x: 0, y: 135, w: 400, h: 30, fill: "road", label: "High Street", labelX: 95 },
      { kind: "rect", x: 185, y: 0, w: 30, h: 300, fill: "road", label: "Station Road", vertical: true },
      { kind: "here", x: 200, y: 288, label: "You are here" },
    ],
    slots: [
      { letter: "A", x: 25, y: 40, w: 60, h: 40 },
      { letter: "B", x: 110, y: 40, w: 60, h: 40 },
      { letter: "C", x: 230, y: 40, w: 60, h: 40 },
      { letter: "D", x: 315, y: 40, w: 60, h: 40 },
      { letter: "E", x: 25, y: 200, w: 60, h: 40 },
      { letter: "F", x: 110, y: 200, w: 60, h: 40 },
      { letter: "G", x: 230, y: 200, w: 60, h: 40 },
      { letter: "H", x: 315, y: 200, w: 60, h: 40 },
    ],
    lines: [
      { text: "Hi! So you want to know where things are in town? No problem." },
      { text: "Right now we're at the bottom of Station Road, here." },
      { text: "Walk north, towards the crossroads where Station Road meets the High Street." },
      { text: "Before you get to the crossroads, on your right, there's the supermarket. That's the big one, not the small shop at the end of the street." },
      { text: "When you get to the crossroads, turn left onto the High Street. The post office is the second building on your left, just after the bank." },
      { text: "If you turn right at the crossroads instead, and walk to the end of the High Street, the bus station is on your left." },
      { text: "The museum is easy to find. Just go straight across the crossroads, and it's on the corner, immediately on your right." },
      { text: "And the hospital? It's a long way from the crossroads, in the top left corner of the map." },
    ],
    questions: [
      { place: "Supermarket", answer: "G" },
      { place: "Post office", answer: "E" },
      { place: "Bus station", answer: "D" },
      { place: "Museum", answer: "C" },
      { place: "Hospital", answer: "A" },
    ],
  },
];

// ---------- Form completion ----------

export interface FormField {
  label: string;
  accept: string[];
  compact?: boolean;
}

export interface FormTask {
  id: string;
  title: string;
  instructionUz: string;
  lines: SpokenLine[];
  fields: FormField[];
}

export const FORM_TASKS: FormTask[] = [
  {
    id: "form-sports",
    title: "Sports centre membership",
    instructionUz: "Telefon suhbati. Formani toʻldir. Raqamlarni raqam bilan yoz (14, 35.50). Ism-familiyani harfma-harf toʻgʻri yoz!",
    lines: [
      { speaker: "A", text: "Good morning, Greenway Sports Centre. How can I help you?" },
      { speaker: "B", text: "Hi, I'd like to become a member, please." },
      { speaker: "A", text: "Of course. Can I have your full name?" },
      { speaker: "B", text: "Yes, it's Daniel Kowalski." },
      { speaker: "A", text: "Could you spell your surname, please?" },
      { speaker: "B", text: "Sure. K. O. W. A. L. S. K. I." },
      { speaker: "A", text: "Thank you. And what's your date of birth?" },
      { speaker: "B", text: "The fourteenth of March, two thousand and five." },
      { speaker: "A", text: "And your phone number?" },
      { speaker: "B", text: "It's oh, double seven, one. Three, nine, four. Two, eight, six." },
      { speaker: "A", text: "Lovely. Which membership would you like? We have the basic plan at twenty-two pounds a month, or the full plan at thirty-five pounds fifty." },
      { speaker: "B", text: "Hmm, the basic one is cheaper, but I want to use the pool too. So I'll take the full plan, please." },
      { speaker: "A", text: "Great. And how did you hear about us?" },
      { speaker: "B", text: "Well, I saw an advert on a bus, but really it was my friend who told me to come." },
      { speaker: "A", text: "And finally, your address?" },
      { speaker: "B", text: "Twenty-seven Hillside Road." },
    ],
    fields: [
      { label: "Surname: ______", accept: ["Kowalski"] },
      { label: "Date of birth: ______ March 2005", accept: ["14", "14th", "fourteenth"] },
      { label: "Phone number: ______", accept: ["0771394286"], compact: true },
      { label: "Membership plan: ______", accept: ["full", "full plan", "the full plan"] },
      { label: "Monthly price: £ ______", accept: ["35.50", "35,50", "35.5"] },
      { label: "Heard about the centre from: a ______", accept: ["friend"] },
      { label: "Address: ______ Hillside Road", accept: ["27", "twenty-seven"] },
    ],
  },
  {
    id: "form-hotel",
    title: "Hotel booking",
    instructionUz: "Mehmonxona bron qilish. Diqqat: odam fikrini oʻzgartiradi — oxirgi javob muhim!",
    lines: [
      { speaker: "A", text: "Hello, Sunrise Hotel, Anna speaking." },
      { speaker: "B", text: "Hello. I'd like to book a room, please." },
      { speaker: "A", text: "Certainly. What dates are you looking for?" },
      { speaker: "B", text: "From the eighteenth of July, until the twenty-first." },
      { speaker: "A", text: "So that's three nights. Would you like a single or a double room?" },
      { speaker: "B", text: "A double, please. Oh, wait. My brother can't come with me now. So just a single room." },
      { speaker: "A", text: "No problem. A single room is sixty-five pounds per night, and that includes breakfast." },
      { speaker: "B", text: "That's fine." },
      { speaker: "A", text: "Can I have your name, please?" },
      { speaker: "B", text: "Bekzod Tursunov. The surname is T. U. R. S. U. N. O. V." },
      { speaker: "A", text: "And an email address?" },
      { speaker: "B", text: "It's bek, dot, tursunov, at mail dot com." },
      { speaker: "A", text: "Will you need a parking space?" },
      { speaker: "B", text: "No, thanks. I'm not driving. I'm coming by train." },
      { speaker: "A", text: "Perfect. The hotel is a ten-minute walk from the station. Your booking reference is H. G. five, two, nine." },
    ],
    fields: [
      { label: "Arrival date: ______ July", accept: ["18", "18th", "eighteenth"] },
      { label: "Number of nights: ______", accept: ["3", "three"] },
      { label: "Room type: ______", accept: ["single", "a single", "single room"] },
      { label: "Price per night: £ ______", accept: ["65", "65.00"] },
      { label: "Surname: ______", accept: ["Tursunov"] },
      { label: "Email: ______ @mail.com", accept: ["bek.tursunov"] },
      { label: "Travelling by: ______", accept: ["train"] },
      { label: "Booking reference: ______", accept: ["HG529"], compact: true },
    ],
  },
  {
    id: "form-lost",
    title: "Lost property",
    instructionUz: "Avtobusda sumka yoʻqolgan. Formani toʻldir. Raqamlar va ranglarga eʼtibor ber.",
    lines: [
      { speaker: "A", text: "City Bus Company, lost property office. How can I help?" },
      { speaker: "B", text: "Hello. I left my bag on a bus yesterday." },
      { speaker: "A", text: "I'm sorry to hear that. Which bus was it?" },
      { speaker: "B", text: "It was the number forty-three. No, sorry, the number thirty-four." },
      { speaker: "A", text: "And what time did you get off the bus?" },
      { speaker: "B", text: "At about quarter past six in the evening." },
      { speaker: "A", text: "Can you describe the bag?" },
      { speaker: "B", text: "It's a black backpack. A small one. It has a red label on the front." },
      { speaker: "A", text: "What was inside it?" },
      { speaker: "B", text: "My laptop, two books, and an umbrella." },
      { speaker: "A", text: "Can I have your name, please?" },
      { speaker: "B", text: "Lola Nazarova. That's N. A. Z. A. R. O. V. A." },
      { speaker: "A", text: "And a phone number?" },
      { speaker: "B", text: "Oh, nine, oh. Double five, six. One, two, eight, three." },
      { speaker: "A", text: "Thank you. If we find it, there is a collection fee of three pounds twenty." },
    ],
    fields: [
      { label: "Bus number: ______", accept: ["34", "thirty-four"] },
      { label: "Time got off: ______ pm", accept: ["6.15", "6:15", "quarter past six"] },
      { label: "Bag: small ______ backpack", accept: ["black"] },
      { label: "Label colour: ______", accept: ["red"] },
      { label: "Inside: a laptop, two ______ and an umbrella", accept: ["books"] },
      { label: "Surname: ______", accept: ["Nazarova"] },
      { label: "Phone: ______", accept: ["0905561283"], compact: true },
      { label: "Collection fee: £ ______", accept: ["3.20", "3,20", "3.2"] },
    ],
  },
];

// ---------- Numbers & spelling drill (endless) ----------

export type DrillKind = "phone" | "price" | "date" | "spelling" | "time" | "number" | "year";

export const DRILL_LABELS: Record<DrillKind, string> = {
  phone: "Telefon raqam",
  price: "Narx (£)",
  date: "Sana",
  spelling: "Harflab aytish",
  time: "Vaqt",
  number: "Katta son",
  year: "Yil",
};

export interface Drill {
  kind: DrillKind;
  spoken: string;
  answers: string[];
  display: string;
  formatUz: string;
  compact?: boolean;
}

const DIGIT_WORDS = ["oh", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const NAMES = [
  "Harrison", "Mitchell", "Thompson", "Fairweather", "Goodwin", "Kennedy", "Phillips", "Bellamy",
  "Whitfield", "Atkinson", "Fitzgerald", "Abbott", "Cooper", "Peterson", "Elliott", "Morrison",
  "Wallace", "Bennett", "Russell", "Gillespie", "Hutchinson", "Barrington", "Oakley", "Kirkwood",
  "Lindsay", "Hollingworth", "Pemberton", "Ashcroft", "Sullivan", "Woodward",
];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Turns "0771" into "oh, double seven, one" the way British speakers say it. */
function speakDigits(group: string): string {
  const parts: string[] = [];
  let i = 0;
  while (i < group.length) {
    const digit = DIGIT_WORDS[Number(group[i])];
    if (group[i + 1] === group[i] && group[i + 2] !== group[i]) {
      parts.push(`double ${digit}`);
      i += 2;
    } else {
      parts.push(digit);
      i += 1;
    }
  }
  return parts.join(", ");
}

function spellLetters(word: string): string {
  const letters = word.toUpperCase().split("");
  const parts: string[] = [];
  let i = 0;
  while (i < letters.length) {
    if (letters[i + 1] === letters[i]) {
      parts.push(`double ${letters[i]}`);
      i += 2;
    } else {
      parts.push(letters[i]);
      i += 1;
    }
  }
  return parts.join(". ");
}

function makePhone(): Drill {
  let digits = "0";
  for (let i = 0; i < 9; i += 1) digits += String(randomInt(0, 9));
  const groups = [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7)];
  return {
    kind: "phone",
    spoken: `The number is ${groups.map(speakDigits).join(". ")}.`,
    answers: [digits],
    display: groups.join(" "),
    formatUz: "Faqat raqamlar (masalan 0771394286)",
    compact: true,
  };
}

function makePrice(): Drill {
  const pounds = randomInt(1, 99);
  const pence = pickRandom([0, 10, 20, 25, 45, 50, 75, 99]);
  const pad = pence.toString().padStart(2, "0");
  const spoken = pence === 0
    ? `It costs ${numberToWords(pounds)} pounds.`
    : `It costs ${numberToWords(pounds)} pounds ${numberToWords(pence)}.`;
  const answers = pence === 0 ? [`${pounds}`, `${pounds}.00`] : [`${pounds}.${pad}`, `${pounds},${pad}`];
  if (pence % 10 === 0 && pence !== 0) answers.push(`${pounds}.${pence / 10}`);
  return { kind: "price", spoken, answers, display: `£${pounds}.${pad}`, formatUz: "Masalan: 14.50", };
}

function makeDate(): Drill {
  const day = randomInt(1, 28);
  const month = pickRandom(MONTHS);
  const suffix = ordinalSuffix(day);
  return {
    kind: "date",
    spoken: `The date is the ${ordinalWords(day)} of ${month}.`,
    answers: [`${day} ${month}`, `${day}${suffix} ${month}`, `${month} ${day}`, `${month} ${day}${suffix}`],
    display: `${day} ${month}`,
    formatUz: "Masalan: 23 March (oy nomini toʻgʻri yoz!)",
  };
}

function makeSpelling(): Drill {
  const name = pickRandom(NAMES);
  return {
    kind: "spelling",
    spoken: `My surname is ${name}. That's ${spellLetters(name)}.`,
    answers: [name],
    display: name,
    formatUz: "Familiyani harfma-harf yoz",
  };
}

function makeTime(): Drill {
  const hour = randomInt(1, 12);
  const minute = pickRandom([0, 15, 30, 45, 5, 10, 20, 25, 40, 50]);
  const nextHour = hour === 12 ? 1 : hour + 1;
  let spoken: string;
  if (minute === 0) spoken = `${numberToWords(hour)} o'clock`;
  else if (minute === 15) spoken = `quarter past ${numberToWords(hour)}`;
  else if (minute === 30) spoken = `half past ${numberToWords(hour)}`;
  else if (minute === 45) spoken = `quarter to ${numberToWords(nextHour)}`;
  else if (minute < 30) spoken = `${numberToWords(minute)} past ${numberToWords(hour)}`;
  else spoken = `${numberToWords(60 - minute)} to ${numberToWords(nextHour)}`;
  const mm = minute.toString().padStart(2, "0");
  return {
    kind: "time",
    spoken: `The class starts at ${spoken}.`,
    answers: [`${hour}:${mm}`, `${hour}.${mm}`],
    display: `${hour}:${mm}`,
    formatUz: "Masalan: 6:45 (quarter to seven = 6:45!)",
  };
}

function makeNumber(): Drill {
  const value = randomInt(110, 9990);
  return {
    kind: "number",
    spoken: `There are ${numberToWords(value)} people.`,
    answers: [`${value}`, value.toLocaleString("en-GB")],
    display: value.toLocaleString("en-GB"),
    formatUz: "Raqam bilan (masalan 3450)",
  };
}

function speakYear(year: number): string {
  if (year >= 2000 && year < 2010) return year === 2000 ? "two thousand" : `two thousand and ${numberToWords(year - 2000)}`;
  const head = numberToWords(Math.floor(year / 100));
  const tail = year % 100;
  if (tail === 0) return `${head} hundred`;
  if (tail < 10) return `${head} oh ${numberToWords(tail)}`;
  return `${head} ${numberToWords(tail)}`;
}

function makeYear(): Drill {
  const year = randomInt(1950, 2030);
  return {
    kind: "year",
    spoken: `It happened in ${speakYear(year)}.`,
    answers: [`${year}`],
    display: `${year}`,
    formatUz: "Masalan: 1998",
  };
}

const MAKERS: Record<DrillKind, () => Drill> = {
  phone: makePhone,
  price: makePrice,
  date: makeDate,
  spelling: makeSpelling,
  time: makeTime,
  number: makeNumber,
  year: makeYear,
};

export function generateDrill(kind: DrillKind): Drill {
  return MAKERS[kind]();
}
