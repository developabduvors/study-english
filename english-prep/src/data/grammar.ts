export type GrammarTopic =
  | "present-simple"
  | "present-continuous"
  | "past-simple"
  | "present-perfect"
  | "future"
  | "comparatives"
  | "quantifiers"
  | "articles"
  | "prepositions"
  | "modals"
  | "there-is-are"
  | "questions"
  | "past-continuous"
  | "irregular-verbs"
  | "possessives"
  | "adverbs"
  | "verb-patterns"
  | "first-conditional"
  | "have-got"
  | "too-enough"
  | "linkers"
  | "time-linkers"
  | "like-as"
  | "conditionals"
  | "relative-clauses";

export interface TopicInfo {
  title: string;
  ruleUz: string;
  formula: string;
}

export const GRAMMAR_TOPIC_IDS = [
  "present-simple", "present-continuous", "past-simple", "past-continuous", "irregular-verbs", "present-perfect",
  "future", "first-conditional", "comparatives", "quantifiers", "articles", "prepositions", "modals",
  "there-is-are", "questions", "possessives", "adverbs", "verb-patterns", "have-got", "too-enough", "linkers",
  "time-linkers", "like-as", "conditionals", "relative-clauses",
] as const satisfies readonly GrammarTopic[];

export const GRAMMAR_TOPICS: Record<GrammarTopic, TopicInfo> = {
  "present-simple": {
    title: "Present Simple",
    formula: "I/you/we/they + V  |  he/she/it + V-s  |  do/does + not + V",
    ruleUz:
      "Odat, har kungi ish, umumiy haqiqat. He/she/it bilan feʼlga -s/-es qoʻshiladi. Inkor va savolda do/does ishlatiladi, feʼl esa -s siz qoladi (doesnʼt go, Does he go?).",
  },
  "present-continuous": {
    title: "Present Continuous",
    formula: "am/is/are + V-ing",
    ruleUz:
      "Hozir, aynan shu payt boʻlayotgan ish. Belgi soʻzlar: now, at the moment, Look!, Listen!, today. Am/is/are TUSHIB QOLMASIN: I am playing (I playing emas).",
  },
  "past-simple": {
    title: "Past Simple",
    formula: "V-ed / 2-shakl  |  didnʼt + V  |  Did + subject + V?",
    ruleUz:
      "Oʻtgan, tugagan ish. Belgi: yesterday, last week, ago, in 2019. Didnʼt va Did dan keyin feʼl 1-shaklda: didnʼt go (didnʼt went emas). Was — I/he/she/it, were — you/we/they.",
  },
  "present-perfect": {
    title: "Present Perfect",
    formula: "have/has + V3 (3-shakl)",
    ruleUz:
      "Natijasi hozir muhim boʻlgan ish yoki tajriba. Belgi: ever, never, already, yet, just, since, for. He/she/it — has. Aniq oʻtgan vaqt (yesterday) bilan ishlatilMAYDI.",
  },
  future: {
    title: "Future (will / going to)",
    formula: "will + V  |  am/is/are going to + V",
    ruleUz:
      "Will — hozir qabul qilingan qaror, taxmin (I think…). Going to — oldindan reja yoki koʻrinib turgan dalil (qora bulut → It is going to rain). Will dan keyin feʼl -s siz.",
  },
  comparatives: {
    title: "Comparatives & Superlatives",
    formula: "short: -er / the -est  |  long: more / the most  |  as … as",
    ruleUz:
      "Qisqa sifat: tall → taller → the tallest. Uzun: interesting → more interesting → the most interesting. Notoʻgʻri: good-better-best, bad-worse-worst. Big → bigger (undosh ikkilanadi), easy → easier. As … as orasida oddiy shakl.",
  },
  quantifiers: {
    title: "Some / Any / Much / Many",
    formula: "some (+) | any (− ?) | much + sanalmaydigan | many + sanaladigan",
    ruleUz:
      "Some — darak gap va taklif/soʻrovda (Can I have some…?). Any — inkor va savolda. Much — sanab boʻlmaydigan (money, water, information). Many — sanaladigan koʻplik (books, students). A lot of — ikkalasiga ham.",
  },
  articles: {
    title: "Articles (a / an / the)",
    formula: "a + undosh tovush | an + unli tovush | the — aniq, yagona",
    ruleUz:
      "An — UNLI TOVUSH bilan boshlansa (an engineer, an hour, an honest man). The — maʼlum yoki yagona narsa (the sun, the east). Sport, ovqat nomlari oldidan artikl yoʻq (play football).",
  },
  prepositions: {
    title: "Prepositions of time & place",
    formula: "at + soat | on + kun/sana | in + oy/yil/fasl",
    ruleUz:
      "AT — aniq vaqt (at 9 oʻclock, at night). ON — kun va sana (on Monday, on 5 May). IN — oy, yil, fasl (in May, in 2005, in summer). Joy: on the table (ustida), in the box (ichida), at the station (nuqta).",
  },
  modals: {
    title: "Modals (can, must, should, have to)",
    formula: "modal + V (1-shakl, to siz)",
    ruleUz:
      "Modal feʼldan keyin feʼl -s siz va to siz: She can sing. Mustnʼt — taqiqlangan. Donʼt have to — shart emas. Should — maslahat. Could — oʻtgan zamondagi qobiliyat.",
  },
  "there-is-are": {
    title: "There is / There are",
    formula: "There is + birlik | There are + koʻplik",
    ruleUz:
      "Biror joyda nimadir borligini aytish. Birlik va sanalmaydigan — there is. Koʻplik — there are. Savol: Is there…? Are there…?",
  },
  questions: {
    title: "Question forms",
    formula: "(Wh-) + yordamchi feʼl + ega + asosiy feʼl?",
    ruleUz:
      "Savolda yordamchi feʼl egadan OLDIN keladi: Where do you live? Born — was/were bilan: Where were you born? Does/Did dan keyin feʼl 1-shaklda.",
  },
  "past-continuous": {
    title: "Past Continuous",
    formula: "was/were + V-ing  |  … when + Past Simple",
    ruleUz:
      "Oʻtmishda maʼlum bir paytda davom etayotgan ish (at 8 pm yesterday I was reading). Uzun ish — Past Continuous, uni boʻlgan qisqa ish — Past Simple: I was walking when I saw him. While + Continuous.",
  },
  "irregular-verbs": {
    title: "Irregular verbs",
    formula: "go – went – gone | see – saw – seen | buy – bought – bought",
    ruleUz:
      "Notoʻgʻri feʼllar -ed olmaydi, ularni yod olish kerak. Past Simple — 2-shakl (went, saw). Present Perfect — 3-shakl (have gone, have seen). Eng koʻp xato: buyed, goed, writed — bunday soʻz YOʻQ.",
  },
  possessives: {
    title: "Pronouns & possessives",
    formula: "I-me-my-mine | he-him-his-his | she-her-her-hers | 's",
    ruleUz:
      "Ega: I/he/she/they. Toʻldiruvchi (feʼldan keyin): me/him/her/them. Egalik + ot: my/his/her/their book. Otsiz: mine/his/hers/theirs. Odamga tegishli: Aliʼs car, my parentsʼ house.",
  },
  adverbs: {
    title: "Adverbs (frequency & manner)",
    formula: "always/usually/often/sometimes/never + V | be + always | adj → adj-ly",
    ruleUz:
      "Takrorlanish ravishi asosiy feʼldan OLDIN (I usually walk), lekin am/is/are dan KEYIN (She is always late). Qanday qilish: quick → quickly, careful → carefully, good → WELL (goodly emas).",
  },
  "verb-patterns": {
    title: "Verb patterns (like doing / want to do)",
    formula: "like/love/enjoy/hate + V-ing | want/need/would like/decide + to V",
    ruleUz:
      "Enjoy, like, love, hate, finish dan keyin -ing: I enjoy reading. Want, need, would like, decide, hope dan keyin to + feʼl: I want to travel. Predlogdan keyin har doim -ing: good at swimming.",
  },
  "first-conditional": {
    title: "First Conditional",
    formula: "If + Present Simple, will + V",
    ruleUz:
      "Real kelajak sharti. If qismida WILL YOʻQ: If it rains, we will stay at home (If it will rain emas). Qismlarning oʻrnini almashtirsa boʻladi: We will stay at home if it rains.",
  },
  "have-got": {
    title: "Have got / Have",
    formula: "I/you/we/they have got | he/she/it has got | Have you got…? = Do you have…?",
    ruleUz:
      "Egalik: I have got a car = I have a car. He/she/it bilan HAS got. Savol: Have you got…? yoki Do you have…? (Do you have got emas!). Inkor: I haven't got = I don't have. Oʻtmishda faqat HAD (had got emas).",
  },
  "too-enough": {
    title: "Too / Enough",
    formula: "too + adj/adv (+ to V) | adj/adv + enough (+ to V) | enough + noun",
    ruleUz:
      "Too — keragidan ortiq, salbiy maʼno: He is too young to drive. Enough — yetarlicha: sifat/ravishdan KEYIN (old enough), otdan OLDIN (enough time). Too much + sanalmaydigan, too many + koʻplik.",
  },
  linkers: {
    title: "Linkers (although, despite, in case…)",
    formula: "although/even though + S+V | despite/in spite of + noun/V-ing | in case + S+V",
    ruleUz:
      "And — qoʻshish, but — qarama-qarshilik, so — natija, because — sabab, or — tanlov. Although / even though dan keyin toʻliq gap (S+V). Despite / in spite of dan keyin OT yoki V-ing (despite the rain, despite being tired). In case — boʻlib qolishi mumkin deb oldindan (ehtiyot uchun). Unless = if not (Unless you hurry = If you donʼt hurry). As long as / provided — faqat shu sharti bilan.",
  },
  "time-linkers": {
    title: "While / During · By / Until / For",
    formula: "while + S+V | during + noun | by = deadline | until = davom etadi | for + muddat",
    ruleUz:
      "Boʻsh joydan keyin GAP kelsa → while (while I was walking), OT kelsa → during (during the film). By — eng kechi shu vaqtgacha, deadline (finish by Friday). Until — ish shu vaqtgacha davom etadi (wait until I come back). For — qancha muddat (for ten years). By the time + gap: By the time we arrived, the film had started.",
  },
  "like-as": {
    title: "Like / As / As if",
    formula: "like + noun | as if + S+V | as = sifatida / chunki / -dek",
    ruleUz:
      "Like + OT — oʻxshab: He runs like a rabbit, She looks like her mother. As if + GAP — goʻyo: He behaves as if he owns the place. As — sifatida (I work as a waiter), chunki (As it was raining, we stayed home), -dek (As you know…, Do it as I showed you).",
  },
  conditionals: {
    title: "Conditionals (0, 2, 3, mixed)",
    formula: "0: if + present, present | 2: if + past, would + V | 3: if + had V3, would have V3",
    ruleUz:
      "0 — doim haqiqat: If you heat ice, it melts. 1 — real kelajak: If it rains, we will stay. 2 — xayoliy hozir: If I had money, I would buy a car (If I were you, I would…). 3 — oʻtmishdagi pushaymon: If I had studied, I would have passed. Mixed — oʻtmish sabab, hozirgi natija: If I had taken that job, I would be living in Paris now. If qismida hech qachon will/would boʻlmaydi.",
  },
  "relative-clauses": {
    title: "Relative clauses (who / which / where)",
    formula: "who — odam | which/that — narsa | where — joy | whose — egalik",
    ruleUz:
      "Ikki gapni bogʻlaydi: The man who lives next door is a doctor. The book which I bought is great. This is the town where I was born. Who — odamlar uchun, which — narsa va hayvonlar uchun, that — ikkalasiga, where — joy uchun.",
  },
};

export interface ChoiceItem {
  id: string;
  topic: GrammarTopic;
  sentence: string;
  options: string[];
  answer: string;
  explainUz: string;
}

export interface ErrorItem {
  id: string;
  topic: GrammarTopic;
  words: string[];
  wrongIndex: number;
  correction: string[];
  explainUz: string;
}

export interface OrderItem {
  id: string;
  topic: GrammarTopic;
  words: string[];
  end: "." | "?";
  uz: string;
}

export const CHOICE_ITEMS: ChoiceItem[] = [
  { id: "c1", topic: "present-simple", sentence: "She ___ to school by bus every day.", options: ["go", "goes", "going", "is go"], answer: "goes", explainUz: "She + har kuni → Present Simple, -es qoʻshiladi." },
  { id: "c2", topic: "present-simple", sentence: "My parents ___ coffee in the evening.", options: ["don't drink", "doesn't drink", "not drink", "aren't drink"], answer: "don't drink", explainUz: "Parents = they → donʼt." },
  { id: "c3", topic: "present-simple", sentence: "___ your brother work in a bank?", options: ["Do", "Does", "Is", "Are"], answer: "Does", explainUz: "Your brother = he → Does." },
  { id: "c4", topic: "present-simple", sentence: "Water ___ at 100 degrees Celsius.", options: ["boil", "boils", "is boiling", "boiled"], answer: "boils", explainUz: "Umumiy haqiqat → Present Simple, water = it → boils." },
  { id: "c5", topic: "present-continuous", sentence: "Look! It ___ outside.", options: ["rains", "is raining", "rain", "raining"], answer: "is raining", explainUz: "Look! → hozir boʻlyapti → is + V-ing." },
  { id: "c6", topic: "present-continuous", sentence: "I can't talk now. I ___ dinner.", options: ["cook", "am cooking", "cooks", "cooked"], answer: "am cooking", explainUz: "Now → am cooking." },
  { id: "c7", topic: "present-continuous", sentence: "What ___ you doing at the moment?", options: ["are", "do", "is", "does"], answer: "are", explainUz: "Doing + at the moment → are you doing." },
  { id: "c8", topic: "present-continuous", sentence: "They usually walk to work, but today they ___ the bus.", options: ["take", "are taking", "takes", "took"], answer: "are taking", explainUz: "Usually — odat, lekin TODAY — vaqtinchalik holat → Continuous." },
  { id: "c9", topic: "past-simple", sentence: "We ___ a great film last night.", options: ["see", "saw", "seen", "seeing"], answer: "saw", explainUz: "Last night → Past Simple, see → saw." },
  { id: "c10", topic: "past-simple", sentence: "___ you go to the party on Saturday?", options: ["Did", "Do", "Were", "Was"], answer: "Did", explainUz: "Oʻtgan shanba, go asosiy feʼl → Did." },
  { id: "c11", topic: "past-simple", sentence: "He ___ his homework yesterday.", options: ["didn't finish", "didn't finished", "not finished", "don't finish"], answer: "didn't finish", explainUz: "Didnʼt dan keyin feʼl 1-shaklda." },
  { id: "c12", topic: "past-simple", sentence: "I ___ very tired after the trip.", options: ["was", "were", "am", "did"], answer: "was", explainUz: "I → was." },
  { id: "c13", topic: "past-simple", sentence: "They ___ in London in 2019.", options: ["live", "lived", "living", "have lived"], answer: "lived", explainUz: "In 2019 — aniq oʻtgan vaqt → Past Simple." },
  { id: "c14", topic: "present-perfect", sentence: "I have never ___ sushi.", options: ["eat", "ate", "eaten", "eating"], answer: "eaten", explainUz: "Have + V3 → eaten." },
  { id: "c15", topic: "present-perfect", sentence: "She ___ already finished her project.", options: ["has", "have", "is", "did"], answer: "has", explainUz: "She + already → has + V3." },
  { id: "c16", topic: "present-perfect", sentence: "Have you ever ___ to Paris?", options: ["been", "go", "went", "be"], answer: "been", explainUz: "Tajriba: Have you ever been to…?" },
  { id: "c17", topic: "present-perfect", sentence: "I ___ here since 2020.", options: ["have lived", "live", "lived", "am live"], answer: "have lived", explainUz: "Since → Present Perfect." },
  { id: "c18", topic: "future", sentence: "Look at those black clouds. It ___ rain.", options: ["is going to", "will", "going to", "is"], answer: "is going to", explainUz: "Koʻrinib turgan dalil (bulut) → going to." },
  { id: "c19", topic: "future", sentence: "I'm tired. I think I ___ go to bed.", options: ["will", "am going", "going", "would"], answer: "will", explainUz: "I think + hozirgi qaror → will." },
  { id: "c20", topic: "future", sentence: "We ___ visit our grandparents next weekend. We bought the tickets.", options: ["are going to", "will", "go", "went"], answer: "are going to", explainUz: "Chipta olingan → oldindan reja → going to." },
  { id: "c21", topic: "comparatives", sentence: "My brother is ___ than me.", options: ["tall", "taller", "tallest", "more tall"], answer: "taller", explainUz: "Than → comparative, qisqa sifat → -er." },
  { id: "c22", topic: "comparatives", sentence: "This is the ___ book I have ever read.", options: ["interesting", "more interesting", "most interesting", "interestingest"], answer: "most interesting", explainUz: "The + uzun sifat → the most." },
  { id: "c23", topic: "comparatives", sentence: "Today is ___ than yesterday.", options: ["bad", "worse", "worst", "badder"], answer: "worse", explainUz: "Bad → worse → the worst (notoʻgʻri)." },
  { id: "c24", topic: "comparatives", sentence: "Tashkent is ___ than Samarkand.", options: ["bigger", "biger", "more big", "biggest"], answer: "bigger", explainUz: "Big → bigger (g ikkilanadi)." },
  { id: "c25", topic: "comparatives", sentence: "She is as ___ as her sister.", options: ["tall", "taller", "tallest", "more tall"], answer: "tall", explainUz: "As … as orasida oddiy sifat." },
  { id: "c26", topic: "quantifiers", sentence: "There isn't ___ milk in the fridge.", options: ["any", "some", "many", "a"], answer: "any", explainUz: "Inkor → any." },
  { id: "c27", topic: "quantifiers", sentence: "How ___ money do you have?", options: ["much", "many", "any", "few"], answer: "much", explainUz: "Money sanalmaydi → much." },
  { id: "c28", topic: "quantifiers", sentence: "Can I have ___ water, please?", options: ["some", "any", "many", "a"], answer: "some", explainUz: "Iltimos/soʻrov → some." },
  { id: "c29", topic: "quantifiers", sentence: "There are ___ students in the room.", options: ["a lot of", "much", "a", "any"], answer: "a lot of", explainUz: "Darak gap, koʻplik → a lot of." },
  { id: "c30", topic: "articles", sentence: "She is ___ engineer.", options: ["an", "a", "the", "—"], answer: "an", explainUz: "Engineer unli tovush bilan → an." },
  { id: "c31", topic: "articles", sentence: "The sun rises in ___ east.", options: ["the", "a", "an", "—"], answer: "the", explainUz: "Tomonlar yagona → the east." },
  { id: "c32", topic: "articles", sentence: "He plays ___ football every Sunday.", options: ["—", "the", "a", "an"], answer: "—", explainUz: "Sport oldidan artikl yoʻq." },
  { id: "c33", topic: "prepositions", sentence: "My birthday is ___ May.", options: ["in", "on", "at", "to"], answer: "in", explainUz: "Oy → in." },
  { id: "c34", topic: "prepositions", sentence: "The meeting starts ___ 9 o'clock.", options: ["at", "in", "on", "by"], answer: "at", explainUz: "Soat → at." },
  { id: "c35", topic: "prepositions", sentence: "I'll see you ___ Monday.", options: ["on", "in", "at", "to"], answer: "on", explainUz: "Kun → on." },
  { id: "c36", topic: "prepositions", sentence: "The keys are ___ the table.", options: ["on", "in", "at", "to"], answer: "on", explainUz: "Stol ustida → on." },
  { id: "c37", topic: "modals", sentence: "You ___ smoke in the hospital. It's not allowed.", options: ["mustn't", "don't have to", "can", "should"], answer: "mustn't", explainUz: "Not allowed → taqiq → mustnʼt." },
  { id: "c38", topic: "modals", sentence: "___ you swim when you were five?", options: ["Could", "Can", "Must", "Should"], answer: "Could", explainUz: "Oʻtgan qobiliyat → could." },
  { id: "c39", topic: "modals", sentence: "You look ill. You ___ see a doctor.", options: ["should", "shouldn't", "mustn't", "can't"], answer: "should", explainUz: "Maslahat → should." },
  { id: "c40", topic: "modals", sentence: "Tomorrow is Sunday, so I ___ get up early.", options: ["don't have to", "mustn't", "must", "have"], answer: "don't have to", explainUz: "Shart emas → donʼt have to." },
  { id: "c41", topic: "there-is-are", sentence: "There ___ two banks in my street.", options: ["are", "is", "be", "has"], answer: "are", explainUz: "Two banks — koʻplik → are." },
  { id: "c42", topic: "there-is-are", sentence: "___ there a supermarket near here?", options: ["Is", "Are", "Do", "Has"], answer: "Is", explainUz: "A supermarket — birlik → Is there." },
  { id: "c43", topic: "questions", sentence: "Where ___ you born?", options: ["were", "was", "did", "are"], answer: "were", explainUz: "Born → was/were, you → were." },
  { id: "c44", topic: "questions", sentence: "What time ___ the train leave?", options: ["does", "do", "is", "are"], answer: "does", explainUz: "The train = it, leave asosiy feʼl → does." },
  { id: "c45", topic: "questions", sentence: "How long ___ you been learning English?", options: ["have", "has", "did", "are"], answer: "have", explainUz: "Been learning → have been (you → have)." },
  { id: "c46", topic: "past-continuous", sentence: "At 8 pm yesterday I ___ TV.", options: ["was watching", "watched", "am watching", "were watching"], answer: "was watching", explainUz: "Oʻtmishdagi aniq paytda davom etayotgan ish → was + V-ing." },
  { id: "c47", topic: "past-continuous", sentence: "I was walking home when it ___ to rain.", options: ["started", "was starting", "starts", "start"], answer: "started", explainUz: "Uzun ishni boʻlgan qisqa ish → Past Simple." },
  { id: "c48", topic: "past-continuous", sentence: "What ___ you doing when I called you?", options: ["were", "was", "did", "are"], answer: "were", explainUz: "You → were + V-ing." },
  { id: "c49", topic: "past-continuous", sentence: "While she ___, the phone rang.", options: ["was cooking", "cooked", "cooks", "is cooking"], answer: "was cooking", explainUz: "While + Past Continuous." },
  { id: "c50", topic: "irregular-verbs", sentence: "Last summer we ___ to the mountains.", options: ["went", "goed", "gone", "go"], answer: "went", explainUz: "Go → went → gone." },
  { id: "c51", topic: "irregular-verbs", sentence: "She ___ a beautiful dress for the party.", options: ["bought", "buyed", "buys", "boughted"], answer: "bought", explainUz: "Buy → bought → bought." },
  { id: "c52", topic: "irregular-verbs", sentence: "I have ___ three emails today.", options: ["written", "wrote", "writed", "write"], answer: "written", explainUz: "Have + V3: write → wrote → written." },
  { id: "c53", topic: "irregular-verbs", sentence: "He ___ his keys yesterday, so he couldn't get in.", options: ["lost", "losed", "loses", "lose"], answer: "lost", explainUz: "Lose → lost → lost." },
  { id: "c54", topic: "possessives", sentence: "This isn't my bag. It's ___.", options: ["hers", "her", "she", "her's"], answer: "hers", explainUz: "Otsiz egalik → hers (apostrofsiz!)." },
  { id: "c55", topic: "possessives", sentence: "Can you help ___ with my homework?", options: ["me", "I", "my", "mine"], answer: "me", explainUz: "Feʼldan keyin → me." },
  { id: "c56", topic: "possessives", sentence: "___ car is red. (Ali)", options: ["Ali's", "Alis", "Ali", "Alis'"], answer: "Ali's", explainUz: "Odamga tegishlilik → ʼs." },
  { id: "c57", topic: "possessives", sentence: "They love ___ new house.", options: ["their", "there", "they're", "theirs"], answer: "their", explainUz: "Egalik + ot → their (there — u yerda, theyʼre — they are)." },
  { id: "c58", topic: "adverbs", sentence: "She ___ late for work.", options: ["is never", "never is", "never", "is nevers"], answer: "is never", explainUz: "Be dan KEYIN ravish: is never." },
  { id: "c59", topic: "adverbs", sentence: "He drives very ___.", options: ["carefully", "careful", "care", "carefuly"], answer: "carefully", explainUz: "Qanday haydaydi? → ravish: careful + ly." },
  { id: "c60", topic: "adverbs", sentence: "My sister speaks English very ___.", options: ["well", "good", "goodly", "better"], answer: "well", explainUz: "Good ning ravishi → well." },
  { id: "c61", topic: "adverbs", sentence: "I ___ breakfast at 7 o'clock.", options: ["usually have", "have usually", "usually has", "am usually have"], answer: "usually have", explainUz: "Asosiy feʼldan OLDIN: usually have." },
  { id: "c62", topic: "verb-patterns", sentence: "I enjoy ___ books in the evening.", options: ["reading", "to read", "read", "reads"], answer: "reading", explainUz: "Enjoy + V-ing." },
  { id: "c63", topic: "verb-patterns", sentence: "We want ___ a new car.", options: ["to buy", "buying", "buy", "bought"], answer: "to buy", explainUz: "Want + to V." },
  { id: "c64", topic: "verb-patterns", sentence: "She is good at ___.", options: ["swimming", "swim", "to swim", "swims"], answer: "swimming", explainUz: "Predlog (at) + V-ing." },
  { id: "c65", topic: "verb-patterns", sentence: "Would you like ___ some tea?", options: ["to have", "having", "have", "had"], answer: "to have", explainUz: "Would like + to V." },
  { id: "c66", topic: "first-conditional", sentence: "If it ___ tomorrow, we will stay at home.", options: ["rains", "will rain", "rain", "rained"], answer: "rains", explainUz: "If qismida will yoʻq → Present Simple." },
  { id: "c67", topic: "first-conditional", sentence: "If you study hard, you ___ the exam.", options: ["will pass", "pass", "passed", "would passing"], answer: "will pass", explainUz: "Natija qismi → will + V." },
  { id: "c68", topic: "first-conditional", sentence: "She will be angry if you ___ late again.", options: ["are", "will be", "be", "were"], answer: "are", explainUz: "If dan keyin Present Simple: if you are." },
  { id: "c69", topic: "first-conditional", sentence: "What will you do if you ___ the job?", options: ["don't get", "won't get", "didn't get", "not get"], answer: "don't get", explainUz: "If + Present Simple inkor: donʼt get." },
  { id: "c70", topic: "have-got", sentence: "My sister ___ long black hair.", options: ["has got", "have got", "has", "is got"], answer: "has got", explainUz: "She → has got." },
  { id: "c71", topic: "have-got", sentence: "___ you got a pen?", options: ["Have", "Do", "Has", "Are"], answer: "Have", explainUz: "Have you got…?" },
  { id: "c72", topic: "have-got", sentence: "Do you ___ any brothers?", options: ["have", "have got", "has", "got"], answer: "have", explainUz: "Do bilan → have (got emas)." },
  { id: "c73", topic: "have-got", sentence: "When I was a child, I ___ a dog.", options: ["had", "had got", "have got", "has"], answer: "had", explainUz: "Oʻtmishda faqat had." },
  { id: "c74", topic: "too-enough", sentence: "He is ___ young to drive a car.", options: ["too", "enough", "very", "so"], answer: "too", explainUz: "Haydash uchun ortiqcha yosh → too." },
  { id: "c75", topic: "too-enough", sentence: "She is ___ to travel alone.", options: ["old enough", "enough old", "too old", "old too"], answer: "old enough", explainUz: "Sifat + enough." },
  { id: "c76", topic: "too-enough", sentence: "We haven't got ___ to finish the project.", options: ["enough time", "time enough", "too time", "too much"], answer: "enough time", explainUz: "Enough + ot." },
  { id: "c77", topic: "too-enough", sentence: "There are ___ people in this room. I can't breathe!", options: ["too many", "too much", "enough", "too"], answer: "too many", explainUz: "People — koʻplik → too many." },
  { id: "c78", topic: "linkers", sentence: "___ it rained heavily, we went outside.", options: ["Although", "Despite", "Because", "So"], answer: "Although", explainUz: "Keyin toʻliq gap (it rained) → although." },
  { id: "c79", topic: "linkers", sentence: "___ the bad weather, we enjoyed our picnic.", options: ["Despite", "Although", "Even though", "But"], answer: "Despite", explainUz: "Keyin ot (the bad weather) → despite." },
  { id: "c80", topic: "linkers", sentence: "Take an umbrella ___ it rains.", options: ["in case", "despite", "although", "so"], answer: "in case", explainUz: "Yogʻib qolishi mumkin deb → in case." },
  { id: "c81", topic: "linkers", sentence: "I was tired, ___ I went to bed early.", options: ["so", "but", "because", "although"], answer: "so", explainUz: "Natija → so." },
  { id: "c82", topic: "relative-clauses", sentence: "The man ___ lives next door is a doctor.", options: ["who", "which", "where", "whose"], answer: "who", explainUz: "Odam → who." },
  { id: "c83", topic: "relative-clauses", sentence: "This is the book ___ I told you about.", options: ["which", "who", "where", "whose"], answer: "which", explainUz: "Narsa → which/that." },
  { id: "c84", topic: "relative-clauses", sentence: "This is the town ___ I was born.", options: ["where", "which", "who", "when"], answer: "where", explainUz: "Joy → where." },
  { id: "c85", topic: "relative-clauses", sentence: "I have a friend ___ father is a pilot.", options: ["whose", "who", "which", "where"], answer: "whose", explainUz: "Egalik (uning otasi) → whose." },
  { id: "c86", topic: "linkers", sentence: "She didn't get the job ___ she had excellent qualifications.", options: ["even though", "despite", "in spite of", "during"], answer: "even though", explainUz: "Keyin gap (she had…) → even though / although." },
  { id: "c87", topic: "linkers", sentence: "He passed the test ___ the fact that he didn't study much.", options: ["despite", "although", "even though", "unless"], answer: "despite", explainUz: "The fact that — ot ibora → despite the fact that + gap." },
  { id: "c88", topic: "linkers", sentence: "___ he is rich, he never buys expensive things.", options: ["Although", "Despite", "In spite of", "Despite of"], answer: "Although", explainUz: "Keyin gap → although. Despite of degan shakl yoʻq." },
  { id: "c89", topic: "linkers", sentence: "They lost the match ___ playing very well.", options: ["in spite of", "although", "though", "even though"], answer: "in spite of", explainUz: "Keyin V-ing (playing) → in spite of / despite." },
  { id: "c90", topic: "linkers", sentence: "I won't call you ___ there is an emergency.", options: ["unless", "as long as", "provided", "while"], answer: "unless", explainUz: "Favqulodda holat boʻlmasa → unless (= if not)." },
  { id: "c91", topic: "linkers", sentence: "You can borrow my car ___ you drive carefully.", options: ["as long as", "unless", "in case", "during"], answer: "as long as", explainUz: "Ehtiyot haydasang, sharti bilan → as long as." },
  { id: "c92", topic: "linkers", sentence: "Write your password down ___ you forget it.", options: ["in case", "unless", "provided", "during"], answer: "in case", explainUz: "Unutib qoʻyishing mumkin, ehtiyot uchun → in case." },
  { id: "c93", topic: "linkers", sentence: "You won't pass the exam ___ you study harder.", options: ["unless", "as long as", "provided", "in case"], answer: "unless", explainUz: "Koʻproq oʻqimasang → unless." },
  { id: "c94", topic: "linkers", sentence: "You can go out tonight ___ you finish your homework first.", options: ["provided", "unless", "in case", "although"], answer: "provided", explainUz: "Faqat shu sharti bilan → provided." },
  { id: "c95", topic: "time-linkers", sentence: "I fell asleep ___ the film.", options: ["during", "while", "for", "as if"], answer: "during", explainUz: "Keyin ot (the film) → during." },
  { id: "c96", topic: "time-linkers", sentence: "___ I was walking home, I saw an old friend.", options: ["While", "During", "Like", "Despite"], answer: "While", explainUz: "Keyin gap (I was walking) → while." },
  { id: "c97", topic: "time-linkers", sentence: "Don't use your phone ___ you are driving.", options: ["while", "during", "for", "despite"], answer: "while", explainUz: "Keyin gap → while." },
  { id: "c98", topic: "time-linkers", sentence: "___ my stay in Tashkent, I visited many museums.", options: ["During", "While", "For", "Until"], answer: "During", explainUz: "Keyin ot (my stay) → during." },
  { id: "c99", topic: "time-linkers", sentence: "I must finish this report ___ Friday.", options: ["by", "until", "during", "while"], answer: "by", explainUz: "Deadline → by." },
  { id: "c100", topic: "time-linkers", sentence: "Please wait here ___ I come back.", options: ["until", "by", "during", "for"], answer: "until", explainUz: "Kutish qaytgunimcha davom etadi → until." },
  { id: "c101", topic: "time-linkers", sentence: "He was ill ___ three weeks.", options: ["for", "during", "while", "until"], answer: "for", explainUz: "Qancha muddat → for." },
  { id: "c102", topic: "time-linkers", sentence: "___ we arrived, the film had already started.", options: ["By the time", "Until", "By", "During"], answer: "By the time", explainUz: "Keyin gap + allaqachon → by the time." },
  { id: "c103", topic: "time-linkers", sentence: "The museum is open ___ 8 p.m. every day.", options: ["until", "by", "for", "during"], answer: "until", explainUz: "Ochiq turish 8 gacha davom etadi → until." },
  { id: "c104", topic: "time-linkers", sentence: "Please return the book ___ Monday.", options: ["by", "until", "for", "while"], answer: "by", explainUz: "Eng kechi dushanba → by." },
  { id: "c105", topic: "like-as", sentence: "This cake tastes ___ chocolate.", options: ["like", "as", "as if", "while"], answer: "like", explainUz: "Keyin ot → like." },
  { id: "c106", topic: "like-as", sentence: "He behaves ___ he owns the place.", options: ["as if", "like", "as", "during"], answer: "as if", explainUz: "Keyin gap, goʻyo → as if." },
  { id: "c107", topic: "like-as", sentence: "Last year I worked ___ a waiter in a café.", options: ["as", "like", "as if", "during"], answer: "as", explainUz: "Kasb, sifatida → as." },
  { id: "c108", topic: "like-as", sentence: "She looks ___ her mother.", options: ["like", "as if", "as", "while"], answer: "like", explainUz: "Keyin ot → like." },
  { id: "c109", topic: "like-as", sentence: "___ it was raining, we stayed at home.", options: ["As", "Like", "During", "Unless"], answer: "As", explainUz: "As = chunki." },
  { id: "c110", topic: "like-as", sentence: "You look so tired, ___ you haven't slept all week.", options: ["as if", "like", "during", "as long as"], answer: "as if", explainUz: "Keyin gap, goʻyo → as if." },
  { id: "c111", topic: "like-as", sentence: "Use this box ___ a table until we buy a new one.", options: ["as", "like", "as if", "while"], answer: "as", explainUz: "Stol sifatida → as." },
  { id: "c112", topic: "like-as", sentence: "___ you know, the exam is on Monday.", options: ["As", "Like", "While", "During"], answer: "As", explainUz: "As you know — bilganingizdek." },
  { id: "c113", topic: "conditionals", sentence: "If you heat ice, it ___.", options: ["melts", "will melt", "would melt", "melted"], answer: "melts", explainUz: "Doim haqiqat → zero: present, present." },
  { id: "c114", topic: "conditionals", sentence: "If I ___ more money, I would buy a bigger house.", options: ["had", "have", "will have", "had had"], answer: "had", explainUz: "Would buy → second: if + past." },
  { id: "c115", topic: "conditionals", sentence: "If I were you, I ___ that job.", options: ["would take", "will take", "would have taken", "take"], answer: "would take", explainUz: "If I were you → would + V." },
  { id: "c116", topic: "conditionals", sentence: "If she had studied harder, she ___ the exam.", options: ["would have passed", "would pass", "will pass", "passed"], answer: "would have passed", explainUz: "If + had V3 → would have + V3." },
  { id: "c117", topic: "conditionals", sentence: "If we had left earlier, we ___ the train.", options: ["wouldn't have missed", "won't miss", "wouldn't miss", "didn't miss"], answer: "wouldn't have missed", explainUz: "Third conditional → wouldn't have + V3." },
  { id: "c118", topic: "conditionals", sentence: "If I had taken that job, I ___ in Paris now.", options: ["would be living", "will live", "would have lived", "lived"], answer: "would be living", explainUz: "Mixed: oʻtmish sabab, hozirgi natija (now) → would + V." },
  { id: "c119", topic: "conditionals", sentence: "If I ___ a bird, I would fly.", options: ["were", "am", "will be", "had been"], answer: "were", explainUz: "Xayoliy hozir → if + were." },
  { id: "c120", topic: "conditionals", sentence: "What would you do if you ___ a million dollars?", options: ["won", "win", "will win", "had won"], answer: "won", explainUz: "Would do → second: if + past." },
  { id: "c121", topic: "conditionals", sentence: "If she ___ the bus, she wouldn't have been late.", options: ["hadn't missed", "didn't miss", "wouldn't miss", "doesn't miss"], answer: "hadn't missed", explainUz: "Wouldn't have been → third: if + had V3." },
];

export const ERROR_ITEMS: ErrorItem[] = [
  { id: "e1", topic: "present-simple", words: ["She", "don't", "like", "coffee."], wrongIndex: 1, correction: ["doesn't", "does not"], explainUz: "She → doesnʼt." },
  { id: "e2", topic: "present-simple", words: ["He", "go", "to", "work", "by", "car."], wrongIndex: 1, correction: ["goes"], explainUz: "He → goes." },
  { id: "e3", topic: "past-simple", words: ["Yesterday", "I", "buy", "a", "new", "phone."], wrongIndex: 2, correction: ["bought"], explainUz: "Yesterday → Past: buy → bought." },
  { id: "e4", topic: "past-simple", words: ["We", "didn't", "went", "to", "school."], wrongIndex: 2, correction: ["go"], explainUz: "Didnʼt + 1-shakl." },
  { id: "e5", topic: "comparatives", words: ["He", "is", "the", "taller", "boy", "in", "the", "class."], wrongIndex: 3, correction: ["tallest"], explainUz: "The … in the class → superlative." },
  { id: "e6", topic: "present-perfect", words: ["I", "has", "finished", "my", "work."], wrongIndex: 1, correction: ["have"], explainUz: "I → have." },
  { id: "e7", topic: "present-perfect", words: ["She", "has", "went", "home."], wrongIndex: 2, correction: ["gone"], explainUz: "Has + V3: go → gone." },
  { id: "e8", topic: "there-is-are", words: ["There", "is", "three", "apples", "on", "the", "table."], wrongIndex: 1, correction: ["are"], explainUz: "Three apples — koʻplik → are." },
  { id: "e9", topic: "quantifiers", words: ["How", "much", "books", "do", "you", "have?"], wrongIndex: 1, correction: ["many"], explainUz: "Books sanaladi → many." },
  { id: "e10", topic: "quantifiers", words: ["I", "need", "an", "information."], wrongIndex: 2, correction: ["some"], explainUz: "Information sanalmaydi → an emas, some." },
  { id: "e11", topic: "articles", words: ["He", "is", "a", "honest", "man."], wrongIndex: 2, correction: ["an"], explainUz: "Honest — h oʻqilmaydi, unli tovush → an." },
  { id: "e12", topic: "prepositions", words: ["I", "was", "born", "on", "2005."], wrongIndex: 3, correction: ["in"], explainUz: "Yil → in." },
  { id: "e13", topic: "prepositions", words: ["See", "you", "in", "Friday."], wrongIndex: 2, correction: ["on"], explainUz: "Kun → on." },
  { id: "e14", topic: "modals", words: ["She", "can", "sings", "very", "well."], wrongIndex: 2, correction: ["sing"], explainUz: "Can + feʼl -s siz." },
  { id: "e15", topic: "questions", words: ["Does", "he", "likes", "pizza?"], wrongIndex: 2, correction: ["like"], explainUz: "Does dan keyin -s yoʻq." },
  { id: "e16", topic: "present-continuous", words: ["They", "is", "watching", "TV", "now."], wrongIndex: 1, correction: ["are"], explainUz: "They → are." },
  { id: "e17", topic: "present-continuous", words: ["I", "am", "play", "football", "now."], wrongIndex: 2, correction: ["playing"], explainUz: "Am + V-ing." },
  { id: "e18", topic: "future", words: ["It", "will", "rains", "tomorrow."], wrongIndex: 2, correction: ["rain"], explainUz: "Will + feʼl -s siz." },
  { id: "e19", topic: "present-continuous", words: ["Look!", "The", "bus", "come."], wrongIndex: 3, correction: ["is coming", "'s coming"], explainUz: "Look! → hozir → is coming." },
  { id: "e20", topic: "comparatives", words: ["This", "test", "is", "easyer", "than", "the", "last", "one."], wrongIndex: 3, correction: ["easier"], explainUz: "Easy → easier (y → i)." },
  { id: "e21", topic: "past-continuous", words: ["I", "was", "sleep", "when", "you", "called."], wrongIndex: 2, correction: ["sleeping"], explainUz: "Was + V-ing." },
  { id: "e22", topic: "irregular-verbs", words: ["We", "buyed", "a", "new", "sofa."], wrongIndex: 1, correction: ["bought"], explainUz: "Buy → bought." },
  { id: "e23", topic: "possessives", words: ["This", "is", "my", "brother", "car."], wrongIndex: 3, correction: ["brother's"], explainUz: "Egalik → brotherʼs car." },
  { id: "e24", topic: "adverbs", words: ["She", "sings", "very", "good."], wrongIndex: 3, correction: ["well"], explainUz: "Qanday kuylaydi? → well." },
  { id: "e25", topic: "verb-patterns", words: ["I", "want", "going", "home."], wrongIndex: 2, correction: ["to go"], explainUz: "Want + to V." },
  { id: "e26", topic: "verb-patterns", words: ["She", "enjoys", "cook", "for", "her", "family."], wrongIndex: 2, correction: ["cooking"], explainUz: "Enjoy + V-ing." },
  { id: "e27", topic: "first-conditional", words: ["If", "you", "come,", "I", "cook", "dinner."], wrongIndex: 4, correction: ["will cook", "'ll cook"], explainUz: "Natija qismi → will cook." },
  { id: "e28", topic: "first-conditional", words: ["If", "it", "snows,", "we", "build", "a", "snowman", "tomorrow."], wrongIndex: 4, correction: ["will build", "'ll build"], explainUz: "Kelajak natijasi → will build." },
  { id: "e29", topic: "have-got", words: ["Do", "you", "have", "got", "a", "car?"], wrongIndex: 0, correction: ["Have"], explainUz: "Have you got…? (Do emas)." },
  { id: "e30", topic: "too-enough", words: ["She", "isn't", "enough", "old", "to", "drive."], wrongIndex: 2, correction: ["old"], explainUz: "Sifat + enough: old enough." },
  { id: "e31", topic: "linkers", words: ["Despite", "it", "was", "cold,", "we", "swam."], wrongIndex: 0, correction: ["Although", "Even though"], explainUz: "Keyin S+V → although." },
  { id: "e32", topic: "relative-clauses", words: ["The", "girl", "which", "sings", "is", "my", "sister."], wrongIndex: 2, correction: ["who", "that"], explainUz: "Odam → who." },
  { id: "e33", topic: "time-linkers", words: ["I", "fell", "asleep", "while", "the", "film."], wrongIndex: 3, correction: ["during"], explainUz: "Keyin ot (the film) → during." },
  { id: "e34", topic: "like-as", words: ["She", "works", "like", "a", "teacher."], wrongIndex: 2, correction: ["as"], explainUz: "Kasbi, sifatida → as." },
  { id: "e35", topic: "conditionals", words: ["If", "she", "had", "studied,", "she", "would", "have", "pass."], wrongIndex: 7, correction: ["passed"], explainUz: "Third conditional: would have + V3 → passed." },
];

export const ORDER_ITEMS: OrderItem[] = [
  { id: "o1", topic: "questions", words: ["Where", "do", "you", "live"], end: "?", uz: "Qayerda yashaysan?" },
  { id: "o2", topic: "past-simple", words: ["What", "did", "you", "do", "yesterday"], end: "?", uz: "Kecha nima qilding?" },
  { id: "o3", topic: "present-simple", words: ["She", "is", "always", "late", "for", "class"], end: ".", uz: "U doim darsga kechikadi." },
  { id: "o4", topic: "present-perfect", words: ["Have", "you", "ever", "been", "to", "London"], end: "?", uz: "Hech Londonda boʻlganmisan?" },
  { id: "o5", topic: "future", words: ["I", "am", "going", "to", "visit", "my", "aunt"], end: ".", uz: "Men xolamnikiga bormoqchiman." },
  { id: "o6", topic: "present-simple", words: ["He", "doesn't", "usually", "eat", "breakfast"], end: ".", uz: "U odatda nonushta qilmaydi." },
  { id: "o7", topic: "there-is-are", words: ["There", "are", "some", "books", "on", "the", "shelf"], end: ".", uz: "Javonda bir nechta kitob bor." },
  { id: "o8", topic: "comparatives", words: ["My", "brother", "is", "older", "than", "me"], end: ".", uz: "Akam mendan katta." },
  { id: "o9", topic: "questions", words: ["How", "often", "do", "you", "go", "swimming"], end: "?", uz: "Qanchalik tez-tez suzishga borasan?" },
  { id: "o10", topic: "past-simple", words: ["We", "didn't", "go", "out", "because", "it", "was", "raining"], end: ".", uz: "Yomgʻir yogʻayotgani uchun tashqariga chiqmadik." },
  { id: "o11", topic: "modals", words: ["Can", "you", "tell", "me", "the", "way", "to", "the", "station"], end: "?", uz: "Vokzalga yoʻlni aytib bera olasizmi?" },
  { id: "o12", topic: "present-perfect", words: ["I", "have", "lived", "here", "for", "five", "years"], end: ".", uz: "Men bu yerda besh yildan beri yashayman." },
];
