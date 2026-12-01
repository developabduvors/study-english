export interface ConnectItem {
  id: string;
  first: string;
  second: string;
  correct: string[];
  options: string[];
  model: string;
}

export const CONNECT_ITEMS: ConnectItem[] = [
  { id: "k1", first: "I was very tired.", second: "I went to bed early.", correct: ["so"], options: ["so", "but", "because", "although"], model: "I was very tired, so I went to bed early." },
  { id: "k2", first: "I like football.", second: "I don't like basketball.", correct: ["but"], options: ["so", "but", "because", "when"], model: "I like football, but I don't like basketball." },
  { id: "k3", first: "I stayed at home.", second: "It was raining.", correct: ["because"], options: ["so", "but", "because", "although"], model: "I stayed at home because it was raining." },
  { id: "k4", first: "It was cold.", second: "We went to the beach.", correct: ["but", "although"], options: ["so", "but", "because", "although"], model: "It was cold, but we went to the beach. / Although it was cold, we went to the beach." },
  { id: "k5", first: "She studies hard.", second: "She wants to pass the exam.", correct: ["because"], options: ["but", "because", "although", "when"], model: "She studies hard because she wants to pass the exam." },
  { id: "k6", first: "I didn't have breakfast.", second: "I'm hungry now.", correct: ["so"], options: ["so", "but", "because", "although"], model: "I didn't have breakfast, so I'm hungry now." },
  { id: "k7", first: "My city is big.", second: "It is very noisy.", correct: ["and"], options: ["and", "but", "because", "although"], model: "My city is big and it is very noisy." },
  { id: "k8", first: "I called him.", second: "He didn't answer.", correct: ["but"], options: ["so", "but", "because", "when"], model: "I called him, but he didn't answer." },
  { id: "k9", first: "He was late.", second: "He missed the bus.", correct: ["because"], options: ["so", "but", "because", "although"], model: "He was late because he missed the bus." },
  { id: "k10", first: "I love reading.", second: "I go to the library every week.", correct: ["so"], options: ["so", "but", "because", "although"], model: "I love reading, so I go to the library every week." },
  { id: "k11", first: "I was walking home.", second: "I saw an old friend.", correct: ["when"], options: ["so", "when", "because", "although"], model: "I was walking home when I saw an old friend." },
  { id: "k12", first: "The film was long.", second: "It was really interesting.", correct: ["but", "although"], options: ["so", "but", "because", "although"], model: "The film was long, but it was really interesting." },
];

export interface ExtendStep {
  key: string;
  starterUz: string;
  starter: string;
}

export const EXTEND_STEPS: ExtendStep[] = [
  { key: "answer", starter: "", starterUz: "1) Toʻgʻridan-toʻgʻri javob ber (Yes, I do / I prefer …)" },
  { key: "reason", starter: "because", starterUz: "2) Sabab qoʻsh — because …" },
  { key: "example", starter: "For example,", starterUz: "3) Misol keltir — For example, …" },
  { key: "extra", starter: "But / Also,", starterUz: "4) Qoʻshimcha fikr — But … / Also, …" },
];

export interface Part1Question {
  id: string;
  question: string;
  model: string;
}

export const PART1_QUESTIONS: Part1Question[] = [
  { id: "p1", question: "Do you like your hometown?", model: "Yes, I really like my hometown because it is quiet and green. For example, there is a big park near my house where I walk every evening. But it is a bit boring for young people." },
  { id: "p2", question: "What do you do in your free time?", model: "In my free time I usually play football because it helps me relax. For example, last Sunday I played with my friends for three hours. I also like watching films." },
  { id: "p3", question: "Do you like cooking?", model: "Not really, because I am not very good at it. For example, last week I tried to make plov and it was terrible! But I want to learn, because it is a useful skill." },
  { id: "p4", question: "What is your favourite season?", model: "My favourite season is spring because the weather is warm but not too hot. For example, in April everything is green and full of flowers. Also, we have Navruz in spring." },
  { id: "p5", question: "Do you prefer mornings or evenings?", model: "I prefer evenings because I feel more active then. For example, I usually do my homework after eight o'clock. But I know that mornings are better for studying." },
  { id: "p6", question: "Tell me about your family.", model: "I have a big family. There are six of us: my parents, two brothers, a sister and me. We are very close because we spend a lot of time together. For example, every Friday we have dinner together." },
  { id: "p7", question: "What did you do last weekend?", model: "Last weekend I visited my grandparents because I hadn't seen them for a month. We cooked together and talked a lot. After that, I went to the cinema with my cousin." },
  { id: "p8", question: "Do you like your school or university?", model: "Yes, I do, because the teachers are friendly and helpful. For example, my English teacher always explains things twice if we don't understand. But the classes start very early." },
];

export interface CueCard {
  id: string;
  topic: string;
  points: string[];
}

export const CUE_CARDS: CueCard[] = [
  { id: "q1", topic: "Describe your favourite place in your city.", points: ["where it is", "what it looks like", "what you do there", "why you like it"] },
  { id: "q2", topic: "Describe a person you admire.", points: ["who this person is", "how you know them", "what they are like", "why you admire them"] },
  { id: "q3", topic: "Describe a memorable trip.", points: ["where you went", "who you went with", "what you did", "why it was memorable"] },
  { id: "q4", topic: "Describe your favourite food.", points: ["what it is", "how it is made", "when you eat it", "why you like it"] },
  { id: "q5", topic: "Describe a gift you received.", points: ["what it was", "who gave it to you", "when you got it", "how you felt"] },
  { id: "q6", topic: "Describe your daily routine.", points: ["when you get up", "what you do in the day", "what you do in the evening", "what you would like to change"] },
  { id: "q7", topic: "Describe a film you enjoyed.", points: ["what it was called", "what it was about", "who you watched it with", "why you enjoyed it"] },
  { id: "q8", topic: "Describe a hobby you enjoy.", points: ["what it is", "when you started", "how often you do it", "why you enjoy it"] },
];

/** Natural phrases to practise linking words together (shadowing). */
export const SHADOW_SENTENCES: string[] = [
  "What do you want to do at the weekend?",
  "I'm going to have a cup of tea.",
  "Can I ask you a question?",
  "I don't know what to do.",
  "It's a lot of fun.",
  "Let me think about it for a moment.",
  "I usually get up at seven o'clock.",
  "Have you ever been to London?",
  "I'd like to talk about my best friend.",
  "First of all, I want to say that it's an interesting question.",
  "To be honest, I'm not really into sport.",
  "On the other hand, it can be quite expensive.",
  "I think it's because people are busy.",
  "That's a good question. Let me see.",
  "Most of my friends live in the city centre.",
];

export const SPEAKING_CONNECTORS: string[] = [
  "because", "so", "but", "and", "also", "for example", "however", "although", "when", "then",
  "after that", "first of all", "firstly", "secondly", "finally", "actually", "to be honest", "i think",
  "in my opinion", "on the other hand", "that's why", "for instance",
];

export const FILLERS: string[] = ["um", "uh", "erm", "er", "hmm", "ah"];

export interface RecitationText {
  id: string;
  title: string;
  /** Paragraphs separated by a blank line. */
  text: string;
  source?: string;
}

/** Texts the teacher asked the group to memorise (from the group chat). */
export const TEACHER_RECITATIONS: RecitationText[] = [
  {
    id: "teacher-seoul",
    title: "Part 2: A city you visited and enjoyed (Seoul)",
    source: "Ustoz, 27-noyabr: “Buni yodlab kelasiz, keyingi dars hamma aytib beradi”",
    text: "If I had to choose one city that genuinely left me speechless, I'd go for Seoul, the capital of South Korea. I had the chance to visit it with my family during the summer holidays, and honestly, it felt like stepping into a completely different world.\n\nWhat caught my attention straight away was the contrast between old and new. On one side, there were beautiful royal palaces with traditional Korean roofs, while just a few streets away, you could see enormous shopping centres and buildings covered in colourful lights. It was almost as if history and the future were living side by side.\n\nOne of the highlights of my visit was exploring Myeongdong, a lively shopping district full of street-food stalls. I even tried some Korean snacks, although I couldn't pronounce half of their names! Later, we visited the Han River, where families were having picnics and young people were riding bicycles. It was one of those moments when you just want time to slow down.\n\nAs for my feelings, I was completely blown away by the city's energy. Coming from Uzbekistan, I found some aspects of Korean culture quite different, but I also noticed similarities, especially the importance of family values and respect for older people.\n\nLooking back, what I appreciate most about Seoul is not just its modern buildings, but the unique atmosphere. It made me realise how much there is to discover beyond my own country. I'd absolutely love to go back one day and experience the city like a local.",
  },
];
