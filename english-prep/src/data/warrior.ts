/**
 * The teacher's IELTS Writing Task 2 materials ("IELTS Warrior" slides):
 * the TIEER body-paragraph ladder, paraphrasing toolkit and the
 * "Discuss both views" essay template.
 */

export type TieerKey = "T" | "I" | "E" | "Ex" | "R";

export interface TieerStep {
  key: TieerKey;
  name: string;
  jobUz: string;
  starters: string[];
  weak: string;
  strong: string;
}

export const TIEER_STEPS: TieerStep[] = [
  {
    key: "T",
    name: "Topic sentence",
    jobUz: "Paragrafni UMUMIY gap bilan och. Aniq fikringni hali aytma — faqat eshikni ochadi.",
    starters: ["There are several advantages of …", "There are a number of drawbacks to …", "A number of factors contribute to …", "This trend has several effects on …"],
    weak: "Online learning is flexible, so working people can study anytime. (bu allaqachon fikr)",
    strong: "There are several advantages of online learning.",
  },
  {
    key: "I",
    name: "Idea",
    jobUz: "Birinchi aniq fikring. Bitta aniq gap — paragrafning qolgani shuni rivojlantiradi.",
    starters: ["The main advantage is that …", "One key reason is that …", "The most significant effect is that …", "Firstly, …"],
    weak: "It is good for people. (juda umumiy)",
    strong: "The main benefit is that learners can study at any time and from any location.",
  },
  {
    key: "E",
    name: "Explanation",
    jobUz: "QANDAY? va NEGA? savollariga javob ber. Fikringni hayot bilan bogʻla — yuqori ball shu yerda.",
    starters: ["This means that …", "The reason for this is …", "In other words, …", "This allows people to …"],
    weak: "It is very useful for everyone. (fikr, mantiq yoʻq)",
    strong: "This means that people with jobs or family duties can fit lessons around their schedules.",
  },
  {
    key: "Ex",
    name: "Example",
    jobUz: "Aniq, real vaziyat bilan isbotla. Shaxsiy hikoya va oʻylab topilgan statistika yoʻq. Formula: a [person] who [situation] can [action].",
    starters: ["For instance, …", "A case in point is …", "Take … as an example."],
    weak: "For example, my friend studies online. (shaxsiy va noaniq)",
    strong: "For instance, a nurse who works night shifts can watch recorded lectures in the morning.",
  },
  {
    key: "R",
    name: "Result",
    jobUz: "Natija bilan tugat: shularning hammasi nimani oʻzgartiradi? Mavzuga qaytib bogʻla.",
    starters: ["As a result, …", "Consequently, …", "Ultimately, …", "This, in turn, leads to …"],
    weak: "So online learning is good. (fikrni takrorlaydi)",
    strong: "As a result, higher education becomes accessible to far more people.",
  },
];

export const TIEER_ORDER: TieerKey[] = ["T", "I", "E", "Ex", "R"];

export interface TieerModel {
  id: string;
  topic: string;
  kind: string;
  sentences: Record<TieerKey, string>;
}

export const TIEER_MODELS: TieerModel[] = [
  {
    id: "online",
    topic: "Online education",
    kind: "Advantages",
    sentences: {
      T: "There are several advantages of online education.",
      I: "The main benefit is that learners can study at any time and from any location.",
      E: "This means that people with jobs or family duties can fit lessons around their schedules instead of giving up their studies.",
      Ex: "For instance, a nurse who works night shifts can watch recorded lectures in the morning.",
      R: "As a result, higher education becomes accessible to far more people.",
    },
  },
  {
    id: "traffic",
    topic: "Traffic congestion in big cities",
    kind: "Causes",
    sentences: {
      T: "A number of factors contribute to traffic congestion in large cities.",
      I: "The primary cause is the rapid growth in the number of private cars.",
      E: "This means that roads built decades ago can no longer handle the volume of vehicles using them every day.",
      Ex: "For instance, a main road designed for a few hundred vehicles an hour may now carry thousands during the morning rush.",
      R: "As a result, commuters waste hours in traffic and air pollution becomes worse.",
    },
  },
  {
    id: "obesity",
    topic: "Obesity among young people",
    kind: "Solutions",
    sentences: {
      T: "There are a few measures that could help address this problem.",
      I: "The most effective step is to improve food education in schools.",
      E: "The reason for this is that children who understand nutrition are more likely to make healthy choices that last into adulthood.",
      Ex: "For example, a pupil who learns to read food labels may choose water instead of a sugary drink.",
      R: "Consequently, fewer young people develop weight problems later in life.",
    },
  },
  {
    id: "social",
    topic: "Social media use among teenagers",
    kind: "Disadvantages",
    sentences: {
      T: "There are a number of drawbacks to social media use among teenagers.",
      I: "The main drawback is that it reduces the time young people spend communicating face to face.",
      E: "This is because hours spent scrolling replace conversations with family and friends, which weakens real-life social skills.",
      Ex: "For instance, a teenager who spends every evening online may struggle to start a conversation in a classroom.",
      R: "As a result, young people may feel more isolated despite being constantly connected.",
    },
  },
  {
    id: "free-uni",
    topic: "University education should be free for everyone",
    kind: "Giving an opinion",
    sentences: {
      T: "There are several reasons why I agree with this statement.",
      I: "The main argument is that free education gives everyone an equal chance to succeed.",
      E: "This means that talented students from low-income families are not forced to abandon their studies because of tuition fees.",
      Ex: "For instance, a gifted student whose parents cannot afford fees can still train as a doctor or an engineer.",
      R: "As a result, society benefits from a wider pool of skilled professionals.",
    },
  },
  {
    id: "diet",
    topic: "Children's diet",
    kind: "Solutions",
    sentences: {
      T: "There are several measures that could improve children's diet.",
      I: "The most effective step is for schools to remove vending machines and junk food from their premises.",
      E: "When unhealthy options are unavailable, pupils must choose better alternatives, and repeated choices become habits.",
      Ex: "For instance, a school that bans sugary drinks from its canteen will see pupils choose water or milk instead.",
      R: "As a result, children develop healthier habits that last into adulthood.",
    },
  },
  {
    id: "transport",
    topic: "Public transport",
    kind: "Advantages",
    sentences: {
      T: "There are several advantages of investing in public transport.",
      I: "The main benefit is that it reduces traffic congestion.",
      E: "This means that fewer private cars occupy the roads at any one time, so journeys become quicker for everyone.",
      Ex: "For instance, a single metro line can carry thousands of commuters per hour without adding one car to the street.",
      R: "Consequently, cities become cleaner and easier to live in.",
    },
  },
];

export interface TieerPrompt {
  topic: string;
  kind: string;
  /** Idea seed shown as a hint, as on the teacher's activity slide. */
  seed: string;
}

export const TIEER_PROMPTS: TieerPrompt[] = [
  { topic: "Public transport", kind: "Advantages", seed: "less traffic, cleaner air" },
  { topic: "Studying abroad", kind: "Disadvantages", seed: "high costs, homesickness" },
  { topic: "Working while studying", kind: "Advantages", seed: "own money, real experience" },
  { topic: "Working while studying", kind: "Disadvantages", seed: "less sleep, less time for homework" },
  { topic: "Smartphones at school", kind: "Disadvantages", seed: "distraction, less face-to-face talk" },
  { topic: "Learning English online", kind: "Advantages", seed: "free videos, study anywhere" },
  { topic: "Fast food", kind: "Effects", seed: "weight problems, less home cooking" },
  { topic: "Living in a big city", kind: "Advantages", seed: "more jobs, better universities" },
  { topic: "Air pollution in cities", kind: "Solutions", seed: "public transport, electric cars" },
  { topic: "Stress among young people", kind: "Causes", seed: "exams, social media" },
];

export const TIEER_TRAPS: { titleUz: string; fixUz: string }[] = [
  { titleUz: "Fikr topic sentence ichida", fixUz: "Ochuvchi gapni umumiy qoldir. Aniq fikrni 2-qadamga saqla." },
  { titleUz: "Explanation yoʻq", fixUz: "Fikrdan toʻgʻri misolga sakrama. “Qanday va nega”ni qoʻsh." },
  { titleUz: "Noaniq misol", fixUz: "“Many people” — misol emas. Aniq vaziyatni nomla." },
  { titleUz: "Natija yoʻq", fixUz: "Paragraf toʻsatdan tugamasin. Yakuniy taʼsirni qoʻsh." },
];

export const TIEER_CHECKLIST: { key: TieerKey; questionUz: string }[] = [
  { key: "T", questionUz: "Ochuvchi gap umumiymi, hali detal yoʻqmi?" },
  { key: "I", questionUz: "Fikr aniq va tushunarlimi?" },
  { key: "E", questionUz: "Qanday va nega ekanini tushuntirdimmi?" },
  { key: "Ex", questionUz: "Misol real va aniqmi?" },
  { key: "R", questionUz: "Natija yakuniy taʼsirni koʻrsatyaptimi?" },
];

// ---------- Paraphrasing ----------

export const PARA_WEAPONS: { name: string; from: string; to: string; noteUz: string }[] = [
  { name: "Synonyms", from: "important", to: "crucial", noteUz: "Sinonim. Lekin har bir sinonim mos kelavermaydi: “tackle a problem” ✓, “tackle a goal” ✗." },
  { name: "Word forms", from: "develop", to: "development", noteUz: "Feʼl ⇄ ot ⇄ sifat ⇄ ravish: bittasini almashtirsang, gap qayta quriladi." },
  { name: "Voice", from: "People believe…", to: "It is believed…", noteUz: "Aktivdan passivga." },
  { name: "Structure", from: "X causes Y", to: "Y results from X", noteUz: "Gap qolipini almashtir." },
];

export const PARA_SYNONYMS: { word: string; options: string }[] = [
  { word: "people", options: "individuals · the public" },
  { word: "important", options: "crucial · vital · significant" },
  { word: "increase", options: "rise · grow · climb" },
  { word: "solve", options: "tackle · address · resolve" },
  { word: "harmful", options: "detrimental · damaging" },
  { word: "children", options: "youngsters · young people" },
];

export const PARA_FORMS: { from: string; to: string }[] = [
  { from: "Technology has developed quickly.", to: "The rapid development of technology…" },
  { from: "People who commit crimes", to: "Criminals" },
  { from: "It is important to be healthy.", to: "Health is of great importance." },
  { from: "Cars pollute the air.", to: "Air pollution caused by cars" },
  { from: "Many people believe that…", to: "It is widely believed that…" },
  { from: "Some think X, others think Y.", to: "Views differ on whether X or Y." },
];

export const PARA_SSS: { step: string; doUz: string }[] = [
  { step: "SPOT", doUz: "Kalit soʻzlarning tagiga chiz. Oʻzgartirib boʻlmaydigan atamalarni (social media, global warming) aylantir." },
  { step: "SWAP", doUz: "Kalit soʻzlarni sinonim va yangi soʻz shakli bilan almashtir. Soʻz birikmasi tabiiymi — tekshir." },
  { step: "SHAPE", doUz: "Yangi ochuvchi va yangi tuzilish bilan gapni qayta qur." },
];

export const PARA_TRAPS: { titleUz: string; exampleUz: string }[] = [
  { titleUz: "Maʼno oʻzgarib ketadi", exampleUz: "cities → towns, increase → get bigger. Bitta notoʻgʻri almashtirish maʼnoni buzadi." },
  { titleUz: "Chiroyli, lekin gʻalati", exampleUz: "“educate kids good manners”. Toʻgʻri ishlata oladigan soʻzlarni tanla." },
  { titleUz: "Yarim nusxa", exampleUz: "Savoldan ketma-ket 4+ soʻz qoldirish — paraphrase emas. Gapni qayta qur." },
];

export interface ParaQuestion {
  id: string;
  question: string;
  /** The teacher's model paraphrase. */
  model: string;
}

export const PARA_QUESTIONS: ParaQuestion[] = [
  {
    id: "roads",
    question: "Some people believe that governments should spend more money on public transport than on building new roads.",
    model: "It is argued by some that authorities should allocate more funding to mass transit systems rather than construct new highways.",
  },
  { id: "museums", question: "Some people say that museums should be free for everyone.", model: "It is argued that museums ought to be accessible to everyone at no charge." },
  { id: "cities", question: "Some people prefer to live in cities, while others prefer the countryside.", model: "Opinions differ over whether urban or rural life is preferable." },
  { id: "stress", question: "Many young people struggle with stress.", model: "Large numbers of youngsters find it hard to cope with pressure." },
  { id: "health", question: "Young people today are less healthy than previous generations.", model: "Today's youth are in poorer health than earlier generations." },
  { id: "home", question: "The number of people working from home has risen sharply.", model: "Remote working has grown dramatically in popularity." },
  { id: "junk", question: "Governments should ban junk food advertising.", model: "Authorities ought to prohibit the promotion of unhealthy food." },
  { id: "crime", question: "Crime is increasing in big cities.", model: "Crime is rising in major cities." },
  { id: "manners", question: "Parents should teach children good manners.", model: "Parents should instil good manners in their children." },
  { id: "online", question: "Many students find online learning difficult.", model: "Many learners struggle with online study." },
];

export const PARA_CHECKLIST: string[] = [
  "Maʼno aynan bir xil",
  "Kamida 2 ta usul ishlatilgan",
  "Soʻz birikmalari tabiiy",
  "Grammatika toʻgʻri",
  "Savoldan 4 soʻzli boʻlak koʻchirilmagan",
  "Ohang akademik va aniq",
];

/** Rule from the teacher's slides: no chunk of this many words copied from the question. */
export const PARA_MAX_COPIED_WORDS = 4;

// ---------- Discuss both views ----------

export type ViewSide = "a" | "b";

export interface BothViewsLine {
  /** Short role label, e.g. "Idea 1". */
  role: string;
  template: string;
  /** Sample when the writer's own opinion is "academic subjects". */
  a: string;
  /** Sample when the writer's own opinion is "practical skills". */
  b: string;
}

export interface BothViewsSection {
  id: string;
  title: string;
  size: string;
  noteUz: string;
  lines: BothViewsLine[];
}

export const BOTH_VIEWS_QUESTION =
  "Some people think that schools should teach practical life skills, while others believe students should focus on academic subjects. Discuss both views and give your opinion.";

export const BOTH_VIEWS_SIDES: Record<ViewSide, string> = {
  a: "Akademik fanlar muhimroq",
  b: "Hayotiy koʻnikmalar muhimroq",
};

const FIXED_INTRO = "In this essay, I will discuss both views and give my own opinion.";
const FIXED_TURN = "On the other hand, others, including myself, believe the latter view is more beneficial for several reasons.";

export const BOTH_VIEWS_SECTIONS: BothViewsSection[] = [
  {
    id: "intro",
    title: "Kirish",
    size: "2 gap",
    noteUz: "Savolni hech qachon koʻchirma. 1-gap savolni paraphrase qiladi. 2-gap qotib qolgan: ikkala fikrni muhokama qilib, oʻz fikringni aytishingni bildiradi.",
    lines: [
      {
        role: "Paraphrase",
        template: "[Paraphrase the question: change the vocabulary and the structure.]",
        a: "People disagree about whether schools ought to teach everyday practical skills or concentrate on traditional academic subjects.",
        b: "People disagree about whether schools ought to teach everyday practical skills or concentrate on traditional academic subjects.",
      },
      { role: "Plan", template: FIXED_INTRO, a: FIXED_INTRO, b: FIXED_INTRO },
    ],
  },
  {
    id: "body1",
    title: "1-paragraf: kamroq qoʻllaydigan fikring",
    size: "4 gap (3–4 boʻlishi mumkin)",
    noteUz: "Bu fikrni adolatli koʻrsat, garchi unga kamroq qoʻshilsang ham. Topic sentence, sabab, misol va natija. Qisqa yoz — bu asosiy paragraf emas.",
    lines: [
      {
        role: "Topic",
        template: "On the one hand, some people believe that [the view you agree with less].",
        a: "On the one hand, some people believe that schools should teach practical life skills such as cooking, budgeting and first aid.",
        b: "On the one hand, some people believe that students should concentrate on academic subjects such as mathematics, science and languages.",
      },
      {
        role: "Reason",
        template: "This is because [explain why they think so].",
        a: "This is because students need these abilities in everyday life, but they rarely learn them at home.",
        b: "This is because these subjects develop logical thinking, train the memory and provide the knowledge needed for university.",
      },
      {
        role: "Example",
        template: "For instance, [a specific, realistic example].",
        a: "For instance, a school leaver who has never managed a budget may quickly fall into debt after moving out.",
        b: "For instance, a student with strong mathematics skills can apply for engineering or medicine courses with confidence and compete for places at top universities.",
      },
      {
        role: "Result",
        template: "As a result, [what supporters of this view conclude].",
        a: "As a result, supporters argue that practical lessons prepare young people for independent adult life.",
        b: "As a result, supporters argue that academic lessons open the door to better careers.",
      },
    ],
  },
  {
    id: "body2",
    title: "2-paragraf: boshqa fikr + oʻz fikring",
    size: "7 gap",
    noteUz: "Zanjir qotib qolgan: topic sentence, fikr, tushuntirish, misol, ikkinchi fikr, tushuntirish, natija. “including myself” soʻzlari fikringni aniq koʻrsatadi.",
    lines: [
      { role: "Topic", template: FIXED_TURN, a: FIXED_TURN, b: FIXED_TURN },
      {
        role: "Idea 1",
        template: "The primary reason is that [idea 1].",
        a: "The primary reason is that academic subjects build the critical thinking and knowledge that every career requires.",
        b: "The primary reason is that practical skills help young people manage real situations every day.",
      },
      {
        role: "Explain 1",
        template: "This is because [explain idea 1].",
        a: "This is because students learn to analyse information, solve problems and express their ideas clearly.",
        b: "This is because tasks such as cooking, saving money and caring for health affect everyone throughout life, whatever career they choose.",
      },
      {
        role: "Example",
        template: "For instance, [example for idea 1].",
        a: "For instance, studying chemistry teaches a learner to test ideas with evidence, a habit that is useful in any profession.",
        b: "For instance, a teenager who knows basic first aid can respond calmly and help quickly when a family member is injured at home.",
      },
      {
        role: "Idea 2",
        template: "One more crucial factor is that [idea 2].",
        a: "One more crucial factor is that practical skills can be learned outside school, while advanced academic knowledge is much harder to gain alone.",
        b: "One more crucial factor is that practical lessons make students more confident and independent.",
      },
      {
        role: "Explain 2",
        template: "It means that [explain idea 2].",
        a: "It means that parents, workplaces and online videos can teach cooking or budgeting, but few people can master physics or literature without a teacher.",
        b: "It means that they can solve ordinary problems themselves instead of depending on their parents, teachers or other adults.",
      },
      {
        role: "Result",
        template: "As a result, [final consequence].",
        a: "As a result, students who focus on academic subjects gain more opportunities in the long term.",
        b: "As a result, they enter adult life better prepared, more responsible and ready to look after themselves and their families.",
      },
    ],
  },
  {
    id: "conclusion",
    title: "Xulosa",
    size: "1 gap",
    noteUz: "“In conclusion” bilan boshla. Kamroq qoʻllaydigan fikr uchun “although”, keyin oʻz fikringni ayt. Yangi fikr qoʻshma.",
    lines: [
      {
        role: "Conclusion",
        template: "In conclusion, although [the view you agree with less], I believe [your view] is more beneficial.",
        a: "In conclusion, although practical life skills are useful, I believe academic subjects are more beneficial for students.",
        b: "In conclusion, although academic subjects are important, I believe practical life skills are more beneficial for students.",
      },
    ],
  },
];

export const BOTH_VIEWS_PRACTICE: string[] = [
  BOTH_VIEWS_QUESTION,
  "Some people prefer to live in cities, while others prefer the countryside. Discuss both views and give your opinion.",
  "Some people think that students should work part-time while studying, while others believe they should focus only on their studies. Discuss both views and give your opinion.",
  "Some people believe that university education should be free, while others think students should pay for it. Discuss both views and give your opinion.",
  "Some people think that children should learn a foreign language at primary school, while others believe they should start at secondary school. Discuss both views and give your opinion.",
];
