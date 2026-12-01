export interface Structure {
  id: string;
  /** Use ___ for the parts the learner fills in. Text in (brackets) is optional. */
  pattern: string;
  meaningUz: string;
  example: string;
  custom?: boolean;
}

export const DEFAULT_STRUCTURES: Structure[] = [
  { id: "s-opinion", pattern: "In my opinion, ___ because ___.", meaningUz: "Menimcha, … chunki …", example: "In my opinion, learning English is important because it helps me find a good job." },
  { id: "s-think", pattern: "I think (that) ___.", meaningUz: "Men oʻylaymanki …", example: "I think that sport makes people healthy." },
  { id: "s-firstly", pattern: "Firstly, ___.", meaningUz: "Birinchidan, …", example: "Firstly, the city has more jobs." },
  { id: "s-secondly", pattern: "Secondly, ___.", meaningUz: "Ikkinchidan, …", example: "Secondly, there are many good universities." },
  { id: "s-example", pattern: "For example, ___.", meaningUz: "Masalan, …", example: "For example, my brother found a job in Tashkent in two weeks." },
  { id: "s-but", pattern: "___, but ___.", meaningUz: "…, lekin …", example: "The city is exciting, but it is very noisy." },
  { id: "s-so", pattern: "___, so ___.", meaningUz: "…, shuning uchun …", example: "I was tired, so I went to bed early." },
  { id: "s-although", pattern: "Although ___, ___.", meaningUz: "Garchi … boʻlsa ham, …", example: "Although it was raining, we played football." },
  { id: "s-notonly", pattern: "___ not only ___ but also ___.", meaningUz: "… nafaqat …, balki … ham", example: "My city is not only beautiful but also very safe." },
  { id: "s-itis", pattern: "It is ___ to ___.", meaningUz: "… qilish … (muhim/qiyin/oson)", example: "It is important to sleep well before an exam." },
  { id: "s-if", pattern: "If ___, ___ will ___.", meaningUz: "Agar …, … boʻladi", example: "If I pass the exam, my parents will be very happy." },
  { id: "s-reasons", pattern: "There are many reasons why ___.", meaningUz: "… ning koʻp sabablari bor", example: "There are many reasons why people move to big cities." },
  { id: "s-conclusion", pattern: "In conclusion, ___.", meaningUz: "Xulosa qilib aytganda, …", example: "In conclusion, I believe that living in a city is better for young people." },
  { id: "s-writing", pattern: "I am writing to ___.", meaningUz: "(Email) Men … uchun yozyapman", example: "I am writing to tell you about my holiday." },
  { id: "s-hope", pattern: "I hope ___.", meaningUz: "Umid qilamanki …", example: "I hope you are well." },
];

export const WRITING_TOPICS: string[] = [
  "your city", "sport", "your family", "phones", "learning English", "your best friend",
  "summer holidays", "food", "school", "the internet", "travelling", "your weekend", "money", "music",
];

export interface BuilderItem {
  id: string;
  structureId: string;
  chunks: string[];
  uz: string;
}

/** Correct order of chunks; they are shuffled when the game starts. */
export const BUILDER_ITEMS: BuilderItem[] = [
  { id: "b1", structureId: "s-opinion", chunks: ["In my opinion,", "learning English", "is very important", "because", "it opens", "many doors."], uz: "Menimcha, ingliz tilini oʻrganish juda muhim, chunki u koʻp eshiklarni ochadi." },
  { id: "b2", structureId: "s-although", chunks: ["Although", "the test", "was difficult,", "I", "passed it."], uz: "Test qiyin boʻlsa ham, men uni topshirdim." },
  { id: "b3", structureId: "s-so", chunks: ["I missed", "the bus,", "so", "I was late", "for class."], uz: "Avtobusga ulgurmadim, shuning uchun darsga kechikdim." },
  { id: "b4", structureId: "s-but", chunks: ["My city", "is small,", "but", "it has", "beautiful parks."], uz: "Shahrim kichik, lekin unda chiroyli parklar bor." },
  { id: "b5", structureId: "s-if", chunks: ["If", "you study", "every day,", "you", "will pass", "the exam."], uz: "Agar har kuni oʻqisang, imtihondan oʻtasan." },
  { id: "b6", structureId: "s-itis", chunks: ["It is", "difficult", "to learn", "a new language", "without practice."], uz: "Mashqsiz yangi til oʻrganish qiyin." },
  { id: "b7", structureId: "s-reasons", chunks: ["There are", "many reasons", "why", "people", "love", "travelling."], uz: "Odamlar sayohatni sevishining koʻp sabablari bor." },
  { id: "b8", structureId: "s-example", chunks: ["For example,", "my sister", "reads", "two books", "every month."], uz: "Masalan, singlim har oy ikkita kitob oʻqiydi." },
  { id: "b9", structureId: "s-conclusion", chunks: ["In conclusion,", "phones", "are useful,", "but", "we should not", "use them", "too much."], uz: "Xulosa qilib aytganda, telefonlar foydali, lekin ulardan haddan tashqari koʻp foydalanmasligimiz kerak." },
  { id: "b10", structureId: "s-writing", chunks: ["I am writing", "to invite you", "to my", "birthday party", "on Saturday."], uz: "Seni shanba kungi tugʻilgan kunimga taklif qilish uchun yozyapman." },
  { id: "b11", structureId: "s-think", chunks: ["I think", "that", "children", "should play", "outside", "more often."], uz: "Menimcha, bolalar tashqarida tez-tez oʻynashlari kerak." },
  { id: "b12", structureId: "s-notonly", chunks: ["Swimming", "is", "not only", "fun", "but also", "good for your health."], uz: "Suzish nafaqat qiziqarli, balki sogʻliq uchun ham foydali." },
];

export interface WritingTask {
  id: string;
  kind: "email" | "opinion" | "description" | "story";
  title: string;
  prompt: string;
  points: string[];
  minWords: number;
  maxWords: number;
  minutes: number;
  minParagraphs: number;
}

export const WRITING_TASKS: WritingTask[] = [
  {
    id: "w-party",
    kind: "email",
    title: "Email: canʼt come to the party",
    prompt: "Your friend invited you to a birthday party, but you can't go. Write an email to your friend.",
    points: ["say sorry", "explain why you can't go", "suggest another time to meet"],
    minWords: 60, maxWords: 80, minutes: 15, minParagraphs: 3,
  },
  {
    id: "w-holiday",
    kind: "email",
    title: "Email: my last holiday",
    prompt: "Write an email to your English teacher about your last holiday.",
    points: ["where you went", "what you did", "how you felt"],
    minWords: 60, maxWords: 80, minutes: 15, minParagraphs: 3,
  },
  {
    id: "w-city",
    kind: "opinion",
    title: "City or countryside?",
    prompt: "Is it better to live in a city or in the countryside? Give reasons and examples.",
    points: ["give your opinion", "two reasons", "an example", "a conclusion"],
    minWords: 100, maxWords: 120, minutes: 20, minParagraphs: 4,
  },
  {
    id: "w-phones",
    kind: "opinion",
    title: "Phones at school",
    prompt: "Should students be allowed to use phones at school? Give reasons and examples.",
    points: ["give your opinion", "two reasons", "an example", "a conclusion"],
    minWords: 100, maxWords: 120, minutes: 20, minParagraphs: 4,
  },
  {
    id: "w-friend",
    kind: "description",
    title: "Describe your best friend",
    prompt: "Write a description of your best friend.",
    points: ["what they look like", "their personality", "what you do together", "why they are important to you"],
    minWords: 80, maxWords: 100, minutes: 18, minParagraphs: 3,
  },
  {
    id: "w-story",
    kind: "story",
    title: "Story: the door",
    prompt: "Write a story that begins: 'When I opened the door, I couldn't believe my eyes...'",
    points: ["what you saw", "what happened next", "how the story ended"],
    minWords: 80, maxWords: 100, minutes: 18, minParagraphs: 3,
  },
];

export const LINKING_WORDS: string[] = [
  "and", "but", "so", "because", "although", "however", "also", "then", "after that", "finally",
  "firstly", "secondly", "for example", "in addition", "in conclusion", "when", "while", "if", "or",
  "moreover", "on the other hand", "besides", "as a result", "for instance",
];

export const OVERUSED_WORDS: string[] = ["very", "good", "nice", "thing", "things", "a lot", "bad"];
