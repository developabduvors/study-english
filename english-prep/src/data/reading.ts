export type ReadingQuestionType = "tfng" | "mcq" | "gap";

export interface ReadingQuestion {
  id: string;
  type: ReadingQuestionType;
  text: string;
  options?: string[];
  answer: string;
  accept?: string[];
  /** Index of the paragraph that contains the answer (used for hints). */
  paragraph: number;
  /** Explains what the QUESTION means — never the answer. */
  explainUz: string;
  keywords: string[];
}

export interface GlossaryEntry {
  word: string;
  uz: string;
}

export interface ReadingPassage {
  id: string;
  title: string;
  level: string;
  minutes: number;
  paragraphs: string[];
  glossary: GlossaryEntry[];
  questions: ReadingQuestion[];
}

export const TFNG_HELP_UZ =
  "TRUE — matnda xuddi shu maʼno bor (boshqa soʻzlar bilan boʻlishi mumkin). FALSE — matnda TESKARI maʼlumot bor. NOT GIVEN — matnda bu haqida umuman maʼlumot yoʻq, taxmin qilma!";

export const READING_PASSAGES: ReadingPassage[] = [
  {
    id: "zoo",
    title: "My Job at the Zoo",
    level: "A2",
    minutes: 12,
    paragraphs: [
      "My name is Tom and I have worked at City Zoo for six years. Before that, I was a teacher, but I always wanted to work with animals. Now I look after the elephants and the giraffes. People often think my job is easy and fun. It is fun, but it is definitely not easy.",
      "My day starts very early. I arrive at the zoo at half past five in the morning, two hours before the other workers. First, I check that all the animals are healthy. Then I prepare their breakfast. An adult elephant eats about 150 kilograms of food every day, so this takes a long time!",
      "In the afternoon, I clean the animals' houses and talk to visitors. Children ask me lots of questions. The most common question is 'Do elephants remember people?' The answer is yes. Our oldest elephant, Ruby, always comes to say hello when she sees me.",
      "The worst part of the job is the weather. In winter it is very cold, and I have to work outside all day. But I would never change my job. Working with animals makes me happy every single day.",
    ],
    glossary: [
      { word: "look after", uz: "qarash, parvarish qilish" },
      { word: "definitely", uz: "albatta, aniq" },
      { word: "healthy", uz: "sogʻlom" },
      { word: "prepare", uz: "tayyorlamoq" },
      { word: "common", uz: "keng tarqalgan, odatiy" },
    ],
    questions: [
      { id: "zoo1", type: "tfng", text: "Tom was a teacher before he worked at the zoo.", answer: "TRUE", paragraph: 0, keywords: ["teacher", "before"], explainUz: "Savol: Tom zooparkdan OLDIN oʻqituvchi boʻlganmi? 1-paragrafda 'before' soʻzini qidir." },
      { id: "zoo2", type: "tfng", text: "Tom looks after lions and tigers.", answer: "FALSE", paragraph: 0, keywords: ["look after"], explainUz: "Savol: Tom sher va yoʻlbarslarga qaraydimi? 'Look after' iborasini topib, qaysi hayvonlar aytilganini solishtir." },
      { id: "zoo3", type: "tfng", text: "Tom gets to work earlier than his colleagues.", answer: "TRUE", paragraph: 1, keywords: ["earlier", "colleagues"], explainUz: "Savol: Tom ishga HAMKASBLARIDAN (colleagues) ertaroq keladimi? Matnda 'colleagues' soʻzi boʻlmasligi mumkin — sinonimini qidir (other workers?)." },
      { id: "zoo4", type: "mcq", text: "How much food does an adult elephant eat every day?", options: ["about 50 kg", "about 105 kg", "about 150 kg", "about 500 kg"], answer: "about 150 kg", paragraph: 1, keywords: ["elephant", "kilograms"], explainUz: "Savol: katta fil kuniga qancha ovqat yeydi? Raqamni diqqat bilan oʻqi — 105 va 150 farq qiladi." },
      { id: "zoo5", type: "tfng", text: "Tom earns a lot of money.", answer: "NOT GIVEN", paragraph: 3, keywords: ["money", "earn"], explainUz: "Savol: Tom koʻp pul topadimi? Matnda maosh/pul haqida biror narsa bormi? Agar yoʻq boʻlsa — bu FALSE emas!" },
      { id: "zoo6", type: "gap", text: "Children ask Tom many ________. (ONE WORD)", answer: "questions", paragraph: 2, keywords: ["children", "ask"], explainUz: "Bolalar Tomdan nimani koʻp soʻrashadi? Javob — matndagi BITTA soʻz, uni aynan koʻchir." },
      { id: "zoo7", type: "mcq", text: "What does Tom dislike about his job?", options: ["the visitors", "the early start", "the weather", "cleaning"], answer: "the weather", paragraph: 3, keywords: ["worst"], explainUz: "Dislike = yoqtirmaslik. Matnda 'the worst part' (eng yomon tomoni) degan iborani qidir." },
      { id: "zoo8", type: "tfng", text: "Tom wants to find a different job.", answer: "FALSE", paragraph: 3, keywords: ["change my job"], explainUz: "Savol: Tom boshqa ish topmoqchimi? 'Different job' = 'change my job'. Oxirgi paragrafni oʻqi." },
    ],
  },
  {
    id: "bicycle",
    title: "The Bicycle: A Short History",
    level: "A2+",
    minutes: 12,
    paragraphs: [
      "Today there are more than one billion bicycles in the world, but the bicycle is quite a new invention. The first bicycle was made in Germany in 1817 by a man called Karl von Drais. It was made of wood and it had no pedals. To move, the rider pushed the ground with his feet.",
      "In the 1860s, people in France added pedals to the front wheel. These bicycles were faster, but they were very uncomfortable. People called them 'boneshakers' because riding them on stone roads was so painful.",
      "Later, in the 1870s, the 'penny-farthing' became popular. It had a very large front wheel and a very small back wheel. It was fast, but it was also dangerous, because the rider sat high above the ground and could easily fall.",
      "Finally, in 1885, John Kemp Starley in England designed the 'safety bicycle'. Its two wheels were the same size, and it used a chain to turn the back wheel. This design was so successful that most bicycles today still look very similar to it.",
    ],
    glossary: [
      { word: "invention", uz: "ixtiro" },
      { word: "rider", uz: "haydovchi (velosiped minuvchi)" },
      { word: "uncomfortable", uz: "noqulay" },
      { word: "painful", uz: "ogʻriqli" },
      { word: "successful", uz: "muvaffaqiyatli" },
    ],
    questions: [
      { id: "bic1", type: "mcq", text: "Where was the first bicycle made?", options: ["France", "England", "Germany", "the USA"], answer: "Germany", paragraph: 0, keywords: ["first bicycle"], explainUz: "Birinchi velosiped QAYERDA yasalgan? Matnda bir nechta mamlakat bor — 'first' soʻzi yonidagisini top." },
      { id: "bic2", type: "tfng", text: "The first bicycle had pedals.", answer: "FALSE", paragraph: 0, keywords: ["pedals"], explainUz: "Birinchi velosipedda pedal boʻlganmi? 'Pedals' soʻzini qidir — 'no' bormi?" },
      { id: "bic3", type: "gap", text: "The first bicycle was made of ________. (ONE WORD)", answer: "wood", paragraph: 0, keywords: ["made of"], explainUz: "'Made of' = nimadan yasalgan. Material nomini top." },
      { id: "bic4", type: "tfng", text: "Boneshakers were faster than the first bicycles.", answer: "TRUE", paragraph: 1, keywords: ["faster"], explainUz: "Boneshaker birinchi velosipeddan TEZROQ boʻlganmi? 2-paragrafda 'faster' soʻzini top." },
      { id: "bic5", type: "tfng", text: "The boneshaker got its name because it was painful to ride.", answer: "TRUE", paragraph: 1, keywords: ["because", "painful"], explainUz: "Nomi ogʻriqli boʻlgani UCHUN qoʻyilganmi? 'because' dan keyingi qismni oʻqi." },
      { id: "bic6", type: "mcq", text: "Why was the penny-farthing dangerous?", options: ["It had no brakes.", "The rider sat very high.", "It was very slow.", "Its wheels were the same size."], answer: "The rider sat very high.", paragraph: 2, keywords: ["dangerous", "because"], explainUz: "Nega xavfli edi? 'dangerous' soʻzidan keyin 'because' bor — sababni oʻsha yerda qidir." },
      { id: "bic7", type: "tfng", text: "Karl von Drais sold many bicycles.", answer: "NOT GIVEN", paragraph: 0, keywords: ["sold"], explainUz: "Drais koʻp velosiped SOTGANmi? Matnda sotish haqida gap bormi? Bilmasang — taxmin qilma." },
      { id: "bic8", type: "gap", text: "The safety bicycle used a ________ to turn the back wheel. (ONE WORD)", answer: "chain", paragraph: 3, keywords: ["back wheel"], explainUz: "Orqa gʻildirakni nima aylantirgan? 'back wheel' soʻzini top va undan oldingi soʻzga qara." },
    ],
  },
  {
    id: "city",
    title: "Starting Again in a New City",
    level: "A2",
    minutes: 12,
    paragraphs: [
      "Last year, Aziza moved from a small town to a big city to study at university. She was excited, but she was also nervous. She did not know anyone, and the city was noisy and crowded.",
      "In the first month, Aziza felt very lonely. She spent most evenings in her room, calling her family on the phone. She also found the public transport confusing. Once, she took the wrong metro line and arrived at her class an hour late.",
      "Things changed when she joined the university photography club. There she met people who had the same interests as her. Every weekend, the club members went to different parts of the city to take photos. Slowly, Aziza began to learn her way around, and she made some close friends.",
      "Now, Aziza says that moving to the city was the best decision of her life. 'It was difficult at the beginning,' she says, 'but if you are patient and try new things, you will feel at home.' Next year, she wants to help new students who feel the same way she did.",
    ],
    glossary: [
      { word: "nervous", uz: "hayajonlangan, xavotirli" },
      { word: "crowded", uz: "odam gavjum" },
      { word: "lonely", uz: "yolgʻiz (his-tuygʻu)" },
      { word: "confusing", uz: "chalkash" },
      { word: "patient", uz: "sabrli" },
    ],
    questions: [
      { id: "city1", type: "tfng", text: "Aziza moved to the city to start a job.", answer: "FALSE", paragraph: 0, keywords: ["moved", "to"], explainUz: "Aziza shaharga ISHLASH uchun koʻchganmi? 'moved … to …' — nima uchun koʻchgani yozilgan." },
      { id: "city2", type: "tfng", text: "Aziza had friends in the city before she moved.", answer: "FALSE", paragraph: 0, keywords: ["know anyone"], explainUz: "Koʻchishdan oldin shaharda doʻstlari bormidi? 'did not know anyone' iborasining maʼnosini oʻyla." },
      { id: "city3", type: "mcq", text: "How did Aziza feel during her first month?", options: ["happy", "lonely", "angry", "bored"], answer: "lonely", paragraph: 1, keywords: ["first month"], explainUz: "Birinchi oyda oʻzini QANDAY his qildi? 'first month' iborasini top." },
      { id: "city4", type: "tfng", text: "Aziza was late for a class because of a mistake on the metro.", answer: "TRUE", paragraph: 1, keywords: ["metro", "late"], explainUz: "Metroda xato qilgani uchun darsga kechikdimi? 'wrong metro line' = metroda xato." },
      { id: "city5", type: "gap", text: "Aziza joined a ________ club at the university. (ONE WORD)", answer: "photography", paragraph: 2, keywords: ["club"], explainUz: "Qanday klubga qoʻshildi? 'club' soʻzidan oldingi soʻz — imlosini toʻgʻri yoz!" },
      { id: "city6", type: "tfng", text: "The club met every weekday.", answer: "FALSE", paragraph: 2, keywords: ["every"], explainUz: "Weekday = ish kunlari (dushanba–juma). Matnda 'every' dan keyin qaysi soʻz bor?" },
      { id: "city7", type: "mcq", text: "What does Aziza want to do next year?", options: ["move to another city", "help new students", "start a photography business", "visit her family more"], answer: "help new students", paragraph: 3, keywords: ["next year"], explainUz: "Kelasi yili nima qilmoqchi? 'Next year' iborasini top." },
      { id: "city8", type: "tfng", text: "Aziza's parents visited her in the city.", answer: "NOT GIVEN", paragraph: 1, keywords: ["family"], explainUz: "Ota-onasi uni KOʻRGANI kelganmi? Matnda oila haqida nima deyilgan — telefonmi yoki tashrifmi?" },
    ],
  },
  {
    id: "sleep",
    title: "Why Sleep Matters",
    level: "B1-",
    minutes: 13,
    paragraphs: [
      "Most adults need between seven and nine hours of sleep every night. Teenagers need even more, about eight to ten hours. However, studies show that many people sleep much less than this, especially students during exam periods.",
      "When we sleep, our brain is still very busy. It organises the information we learned during the day and stores it as memories. This is why students who sleep well before an exam often remember more than students who stay up all night studying.",
      "Lack of sleep has many negative effects. People who do not sleep enough often feel tired and find it hard to concentrate. They are also more likely to get ill, because sleep helps the body fight infections.",
      "So how can we sleep better? Experts suggest going to bed at the same time every day, even at weekends. They also recommend avoiding phones and computers for an hour before bed, because the light from screens tells the brain that it is still daytime.",
    ],
    glossary: [
      { word: "however", uz: "biroq, lekin" },
      { word: "stores", uz: "saqlaydi" },
      { word: "lack of", uz: "yetishmasligi" },
      { word: "concentrate", uz: "diqqatni jamlamoq" },
      { word: "avoiding", uz: "qochish, ishlatmaslik" },
    ],
    questions: [
      { id: "sl1", type: "mcq", text: "How many hours of sleep do teenagers need?", options: ["6–7", "7–9", "8–10", "10–12"], answer: "8–10", paragraph: 0, keywords: ["teenagers"], explainUz: "Oʻsmirlar (teenagers) necha soat uxlashi kerak? Kattalar (adults) bilan adashtirma!" },
      { id: "sl2", type: "tfng", text: "Many students sleep less during exam periods.", answer: "TRUE", paragraph: 0, keywords: ["exam periods"], explainUz: "Imtihon paytida koʻp talabalar kamroq uxlaydimi? 1-paragraf oxirini oʻqi." },
      { id: "sl3", type: "tfng", text: "The brain stops working when we sleep.", answer: "FALSE", paragraph: 1, keywords: ["brain", "busy"], explainUz: "Uxlaganda miya ishlashdan TOʻXTAYDImi? 'busy' soʻzi nimani bildiradi?" },
      { id: "sl4", type: "gap", text: "During sleep, the brain stores information as ________. (ONE WORD)", answer: "memories", paragraph: 1, keywords: ["stores"], explainUz: "Miya maʼlumotni nima sifatida saqlaydi? 'stores it as …' dan keyingi soʻz." },
      { id: "sl5", type: "tfng", text: "Students who study all night usually get better exam results.", answer: "FALSE", paragraph: 1, keywords: ["stay up all night"], explainUz: "Tun boʻyi oʻqiganlar yaxshiroq natija oladimi? 'stay up all night' = tun boʻyi uxlamaslik. Ular haqida nima deyilgan?" },
      { id: "sl6", type: "mcq", text: "Why do people who don't sleep enough get ill more often?", options: ["They eat badly.", "Sleep helps the body fight infections.", "They exercise less.", "They drink too much coffee."], answer: "Sleep helps the body fight infections.", paragraph: 2, keywords: ["ill", "because"], explainUz: "Nega kam uxlaganlar tez kasal boʻladi? 'get ill' va undan keyingi 'because' ni top." },
      { id: "sl7", type: "tfng", text: "Experts say it is fine to go to bed later at weekends.", answer: "FALSE", paragraph: 3, keywords: ["same time", "weekends"], explainUz: "Mutaxassislar dam olish kunlari kechroq yotish mumkin deyishadimi? 'even at weekends' iborasiga eʼtibor ber." },
      { id: "sl8", type: "gap", text: "The light from screens tells the brain it is still ________. (ONE WORD)", answer: "daytime", paragraph: 3, keywords: ["screens"], explainUz: "Ekran nuri miyaga nima deydi? Oxirgi gapdagi oxirgi soʻzga qara." },
    ],
  },
];

// ---------- Guess from context ----------

export interface ContextItem {
  id: string;
  sentence: string;
  word: string;
  options: string[];
  answer: string;
  clueUz: string;
}

export const CONTEXT_ITEMS: ContextItem[] = [
  { id: "cx1", sentence: "The room was so tiny that only one bed could fit inside.", word: "tiny", options: ["juda kichik", "juda chiroyli", "juda qorongʻi", "juda issiq"], answer: "juda kichik", clueUz: "Faqat BITTA karavot sigʻadi — demak xona qanday?" },
  { id: "cx2", sentence: "After running for two hours, he was exhausted and lay down on the grass.", word: "exhausted", options: ["xursand", "juda charchagan", "och", "kasal"], answer: "juda charchagan", clueUz: "2 soat yugurgandan keyin yerga yotib oldi — nega?" },
  { id: "cx3", sentence: "The film was so dull that half the audience fell asleep.", word: "dull", options: ["qiziq", "qoʻrqinchli", "zerikarli", "uzun"], answer: "zerikarli", clueUz: "Odamlar uxlab qolishdi — film qanday boʻlgan?" },
  { id: "cx4", sentence: "She was furious when she saw that someone had broken her new phone.", word: "furious", options: ["juda jahli chiqqan", "hayron", "xafa emas", "xotirjam"], answer: "juda jahli chiqqan", clueUz: "Yangi telefonini sindirishgan — qanday his qiladi?" },
  { id: "cx5", sentence: "The streets were deserted; there was nobody there at all.", word: "deserted", options: ["gavjum", "kimsasiz", "toza", "keng"], answer: "kimsasiz", clueUz: "'nobody there' — hech kim yoʻq." },
  { id: "cx6", sentence: "I can't afford a new car. They are too expensive for me.", word: "afford", options: ["haydash", "sotib olishga puli yetmoq", "yoqtirmoq", "tanlamoq"], answer: "sotib olishga puli yetmoq", clueUz: "'too expensive' — juda qimmat. Demak nima qila olmaydi?" },
  { id: "cx7", sentence: "The soup was boiling, so I waited for it to cool down before eating.", word: "boiling", options: ["muzdek", "qaynayotgan", "shoʻr", "mazali"], answer: "qaynayotgan", clueUz: "Sovishini kutdi — demak avval qanday edi?" },
  { id: "cx8", sentence: "He is very generous. He always shares his food and money with others.", word: "generous", options: ["saxiy", "xasis", "dangasa", "aqlli"], answer: "saxiy", clueUz: "Doim ovqat va pulini boshqalar bilan boʻlishadi." },
  { id: "cx9", sentence: "The instructions were so confusing that nobody knew what to do.", word: "confusing", options: ["oson", "chalkash", "qisqa", "foydali"], answer: "chalkash", clueUz: "Hech kim nima qilishni bilmadi — koʻrsatma qanday edi?" },
  { id: "cx10", sentence: "We postponed the match until next week because of the heavy rain.", word: "postponed", options: ["yutdik", "boshladik", "keyinga qoldirdik", "bekor qildik"], answer: "keyinga qoldirdik", clueUz: "'until next week' — kelasi haftagacha. Bekor qilish emas!" },
];
