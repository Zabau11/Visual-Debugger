export type SkillMapNodeState = "locked" | "unlocked" | "in-progress" | "mastered";

export type SkillMapNode = {
  id: string;
  label: string;
  x: number;
  y: number;
  state: SkillMapNodeState;
  cluster: string;
};

export type DifficultyBucket = "Usor" | "Mediu" | "Greu";

export type DifficultyProgress = {
  bucket: DifficultyBucket;
  solved: number;
  total: number;
  averageRating: number;
};

export const studentProfileProgress = {
  studentName: "Elena Ionescu",
  totalSolved: 128,
  solvedThisWeek: 14,
  currentDifficulty: "Mediu" as DifficultyBucket,
  difficultyBreakdown: [
    { bucket: "Usor", solved: 52, total: 60, averageRating: 950 },
    { bucket: "Mediu", solved: 58, total: 95, averageRating: 1420 },
    { bucket: "Greu", solved: 18, total: 45, averageRating: 1870 },
  ] satisfies DifficultyProgress[],
};

export const heroMetrics = [
  { label: "XP azi", value: "420", delta: "+12% vs ieri" },
  { label: "Rata rezolvare", value: "86%", delta: "pe ultimele 14 zile" },
  { label: "Fereastra focus", value: "72m", delta: "medie sesiune profunda" },
];

export const nextStep = {
  eyebrow: "Urmatorul pas AI",
  title: "Sume prefix -> Fereastra glisanta",
  summary:
    "AI-ul a detectat ca stapanesti deja tranzitiile simple pe tablouri, dar pierzi timp la optimizarea ferestrelor. Urmatorul pas maxim de randament este trecerea spre fereastra glisanta pe secvente compacte.",
  concept: "Invariantele ferestrei",
  eta: "24 min",
  reward: "140 XP",
  challenge: "Rezolva: Segment cu suma maxima",
};

export const continueSession = {
  title: "Continuare sesiune",
  context: "Ultima oprire a fost intr-un laborator cu doi pointeri, cu urma partial salvata.",
  route: "/playground",
  cta: "Reia simularea",
};

export const duelInvites = [
  { opponent: "mia.graph", mode: "Sprint clasat", startsIn: "6 min", ratingDelta: "+18 / -14" },
  { opponent: "theo.dp", mode: "Duel de antrenament", startsIn: "19 min", ratingDelta: "antrenament" },
];

export const dailyFocus = [
  {
    title: "Capitol de frontiera",
    subtitle: "Teorie interactiva pentru fereastra glisanta",
    meta: "18 min",
    status: "In progres",
    href: "/paths",
  },
  {
    title: "Problema oficiala",
    subtitle: "Segment cu suma maxima",
    meta: "Dificultate 1200",
    status: "Pregatit",
    href: "/problems",
  },
  {
    title: "Review comunitar",
    subtitle: "Compara doua abordari de sume prefix",
    meta: "7 comentarii noi",
    status: "Nou",
    href: "/community",
  },
];

export const activityFeed = [
  { title: "Nod deblocat", detail: "Bazele ferestrei glisante au trecut in clusterul activ.", time: "acum 14 min" },
  { title: "Perspectiva AI", detail: "Timpul pierdut la depanare vine in principal din verificarile de margine.", time: "acum 38 min" },
  { title: "Insigna avansata", detail: "Precizia cautarii binare a fost obtinuta dupa 9 probleme perfecte.", time: "ieri" },
  { title: "Duel finalizat", detail: "Victorie in 11:42 contra lui alex.heap.", time: "ieri" },
];

export const skillRadar = [
  { label: "Algoritmi", value: 84 },
  { label: "Structuri", value: 76 },
  { label: "Matematica", value: 61 },
  { label: "Viteza", value: 73 },
  { label: "Acuratete", value: 88 },
  { label: "Depanare", value: 79 },
];

export const skillMapNodes: SkillMapNode[] = [
  { id: "variables", label: "Variabile", x: 6, y: 72, state: "mastered", cluster: "Fundamente" },
  { id: "loops", label: "Bucle", x: 17, y: 58, state: "mastered", cluster: "Fundamente" },
  { id: "arrays", label: "Tablouri", x: 28, y: 48, state: "mastered", cluster: "Nucleu DSA" },
  { id: "prefix", label: "Sume prefix", x: 43, y: 38, state: "in-progress", cluster: "Nucleu DSA" },
  { id: "window", label: "Fereastra glisanta", x: 58, y: 28, state: "unlocked", cluster: "Nucleu DSA" },
  { id: "binary", label: "Cautare binara", x: 62, y: 58, state: "unlocked", cluster: "Cautare" },
  { id: "graphs", label: "Grafuri", x: 76, y: 44, state: "locked", cluster: "Avansat" },
  { id: "dp", label: "Programare dinamica", x: 88, y: 24, state: "locked", cluster: "Avansat" },
];

export const skillMapEdges: Array<[string, string]> = [
  ["variables", "loops"],
  ["loops", "arrays"],
  ["arrays", "prefix"],
  ["prefix", "window"],
  ["arrays", "binary"],
  ["window", "graphs"],
  ["binary", "graphs"],
  ["window", "dp"],
];

export const launchpadCards = [
  {
    title: "Trasee de invatare",
    description: "Harta 3D a competentelor, deblocari, stapanire si recomandari secventiale.",
    href: "/paths",
    status: "Pregatit pentru extindere",
  },
  {
    title: "Laborator si vizualizator",
    description: "Editor, cronologie, inspector de urme si scene animate pentru structuri de date.",
    href: "/playground",
    status: "Diferentiator principal",
  },
  {
    title: "Arena si comunitate",
    description: "Potrivire in timp real, revizuire de cod in comunitate si reactii vizuale de la mentori.",
    href: "/arena",
    status: "Strat in timp real",
  },
];

export type ModuleOutline = {
  title: string;
  tagline: string;
  description: string;
  bullets: string[];
  techNotes: string[];
  milestone: string;
};

export const moduleOutlines: Record<string, ModuleOutline> = {
  paths: {
    title: "Trasee de invatare",
    tagline: "Harta de competente cinematica pentru progres algoritmic",
    description:
      "Aceasta zona transpune capitolele si prerechizitele din plan intr-o harta navigabila, cu noduri animate, progres granular si recomandari de stapanire.",
    bullets: [
      "Clustere de competente pentru Fundamente, Nucleu DSA, Grafuri, PD si Matematica pentru CP.",
      "Previzualizare de nod cu durata, XP, prerechizite si probleme asociate.",
      "Legaturi vizuale care explica clar traseul de deblocare.",
    ],
    techNotes: [
      "React Three Fiber pentru scena hartii de competente.",
      "Motion pentru panouri si tranzitii de aparitie.",
      "Serviciu de progres care sincronizeaza stapanirea si logica de deblocare.",
    ],
    milestone: "Urmatorul pas: implementare scena 3D reala peste aceeasi semantica de noduri.",
  },
  problems: {
    title: "Arhiva de probleme",
    tagline: "Arhiva riguroasa de probleme, filtrare si triere",
    description:
      "Arhiva devine suprafata de practica oficiala: filtre pe dificultate si etichete, istoric personal, editorial, progres si recomandari AI bazate pe goluri de competente.",
    bullets: [
      "Filtre pentru rating, tema, stare si sursa.",
      "Legatura bidirectionala cu Trasee de invatare si panoul principal.",
      "Acces rapid la modul provocare si rapoarte de performanta.",
    ],
    techNotes: [
      "Index de cautare pentru probleme si etichete.",
      "Caching pentru agregatele personale din panoul principal.",
      "Versionare pentru enunt si seturi de teste.",
    ],
    milestone: "Urmatorul pas: tabel filtrabil cu scor, verdict si recomandari contextuale.",
  },
  playground: {
    title: "Laborator si vizualizator",
    tagline: "Editorul si motorul cinematic lucreaza impreuna",
    description:
      "Mod provocare pentru probleme oficiale si laborator pentru experimente libere, ambele conectate la acelasi flux de urmarire si vizualizare.",
    bullets: [
      "Layout cu editor central, enunt sau configurare scenariu in stanga si vizualizator in dreapta.",
      "Cronologie, inspector de variabile, controale pe pasi si marcaje de executie.",
      "Separare clara intre rulare libera si trimitere oficiala catre evaluator.",
    ],
    techNotes: [
      "Monaco Editor pentru cod.",
      "Evenimente de urmarire standardizate intre procesator si interfata.",
      "Tutor AI alimentat de instantanee si detectie de tipare.",
    ],
    milestone: "Urmatorul pas: conectare cu Monaco si simularea primelor evenimente de urmarire.",
  },
  contests: {
    title: "Concursuri",
    tagline: "Competitie structurata, eleganta si predictibila",
    description:
      "Zona de concursuri centralizeaza programul, camerele de asteptare active, reluarile si raportarea post-concurs pentru elevi si mentori.",
    bullets: [
      "Calendar pentru evenimente saptamanale si runde speciale.",
      "Intrare rapida in camera de asteptare, clasament si rezumat.",
      "Legatura cu Arena pentru provocari 1v1 derivate din concursuri.",
    ],
    techNotes: [
      "Clasamente materializate pentru intervale mari de trafic.",
      "Orchestrare cron pentru start si final de concurs.",
      "Snapshot-uri persistente pentru reluari.",
    ],
    milestone: "Urmatorul pas: calendar de concursuri si schelet de clasament.",
  },
  arena: {
    title: "Arena",
    tagline: "Dueluri in timp real cu progres vizibil, cod ascuns",
    description:
      "Arena introduce potrivire in timp real, masina de stari pentru dueluri si un ecran de meci in care ambii jucatori vad progresul oponentului fara a expune implementarea.",
    bullets: [
      "Coada, camera de asteptare, dezvaluire, codare in timp real, rezolutie evaluator si actualizare rating.",
      "Prezenta, anti-abandon si semnalizare pe trecere pe exemple / numar de trimiteri.",
      "Reluare de duel si perspective pentru antrenament ulterior.",
    ],
    techNotes: [
      "Redis pentru prezenta si potrivire.",
      "WebSockets pentru actualizari in timp real.",
      "Masina de stari stricta pentru tranzitiile meciului.",
    ],
    milestone: "Urmatorul pas: camera de asteptare in timp real si carduri pentru invitatii 1v1.",
  },
  community: {
    title: "Comunitate",
    tagline: "Reactii vizuale, mentorat si comparatie de abordari",
    description:
      "Comunitatea este construita in jurul revizuirii tehnice: postari cu animatii de executie, comentarii pe cronologie si reputatie pentru reactiile valoroase.",
    bullets: [
      "Postari cu solutie, animatie si intrebare tinta.",
      "Comentarii contextualizate pe momentele cheie din executie.",
      "Insigne si reputatie pentru mentori verificati.",
    ],
    techNotes: [
      "Model de comentarii ancorate in cronologia de urmarire.",
      "Moderare si raportare cu actiuni discrete.",
      "Suprafata dedicata pentru sumar AI al reactiilor.",
    ],
    milestone: "Urmatorul pas: flux de postari si fire de reactii contextuale.",
  },
  settings: {
    title: "Setari",
    tagline: "Control fin pentru cont, editor si notificari",
    description:
      "Aceasta zona va contine configurarea editorului, a profilului, a preferintelor Tutor AI, a notificarilor de duel si a setarilor de securitate.",
    bullets: [
      "Teme si preferinte editor.",
      "Control granular pentru notificari si confidentialitate.",
      "Preferinte pentru indicii AI si nivelul de intruziune vizuala.",
    ],
    techNotes: [
      "Serviciu de profil si abonamente la evenimente.",
      "Persistenta preferintelor in PostgreSQL.",
      "Flag-uri de functionalitate pentru experimente de onboarding.",
    ],
    milestone: "Urmatorul pas: formular pentru preferinte de editor si matrice de notificari.",
  },
};
