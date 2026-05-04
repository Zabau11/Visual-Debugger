# Codex: Next-Gen Algorithmic Learning Ecosystem

## 1. Product Vision

`Codex` este o platforma premium de invatare a programarii algoritmice care combina:

- disciplina competitiva si evaluarea riguroasa din ecosistemele tip `Codeforces`
- explicatiile vizuale si intuitia matematica inspirate de `3Blue1Brown`
- un mediu social orientat spre progres, nu spre zgomot

Obiectivul produsului este sa transforme invatarea algoritmilor dintr-o colectie de probleme izolate intr-un sistem coerent de:

- invatare ghidata
- practica cu feedback instant
- vizualizare a executiei
- competitie in timp real
- mentorat comunitar asistat de AI

## 2. North Star Experience

Experienta centrala trebuie sa raspunda la trei intrebari in fiecare sesiune:

1. `Ce invat acum?`
2. `Pe ce problema trebuie sa lucrez mai departe?`
3. `De ce codul meu se comporta asa?`

Fluxul ideal al elevului:

1. Deschide dashboard-ul.
2. Primeste recomandarea AI: `urmatorul concept` + `urmatoarea problema`.
3. Intra intr-un nod din `Learning Paths`.
4. Parcurge o micro-lectie video + teorie interactiva.
5. Deschide `Challenge` pentru problema oficiala sau `Sandbox` pentru explorare libera.
6. Ruleaza codul si vede trace-ul animat.
7. Daca se blocheaza, AI Tutor ofera hint-uri vizuale bazate pe executie.
8. Castiga XP, completeaza streak-ul si deblocheaza noduri noi.
9. Intra intr-un duel sau posteaza o animatie in comunitate pentru review.

## 3. Product Pillars

### 3.1 Precision Learning

Fiecare concept este legat de prerechizite, probleme si semnale de competenta. Platforma nu este o biblioteca plata, ci o harta de progres.

### 3.2 Visual Reasoning

Fiecare algoritm important trebuie sa poata fi vazut, nu doar citit. Trace-ul de executie este o resursa didactica, nu doar un instrument de debug.

### 3.3 Competitive Momentum

Competitia este introdusa controlat prin dueluri, clasamente si obiective zilnice, fara a sabota claritatea sau calmul produsului.

### 3.4 Expert Feel

Totul trebuie sa arate si sa se simta ca un instrument de inalta precizie pentru oameni ambitiosi:

- minimal
- rapid
- elegant
- fara UI infantil

## 4. Information Architecture

### 4.1 Top-Level Navigation

- `Dashboard`
- `Learning Paths`
- `Problems Archive`
- `Playground`
- `Contests`
- `Arena`
- `Community`
- `Profile`
- `Settings`

### 4.2 Core Route Map

```txt
/
/dashboard
/paths
/paths/[pathSlug]
/paths/[pathSlug]/[chapterSlug]
/problems
/problems/[problemId]
/playground
/playground/challenge/[problemId]
/playground/sandbox
/arena
/arena/lobby
/arena/match/[matchId]
/community
/community/reviews
/community/posts/[postId]
/profile/[username]
/settings
```

## 5. Main Dashboard Structure

### 5.1 Page Layout

| Sectiune | Functionalitate |
|---|---|
| Header | Cautare globala, notificari dueluri, XP si Level, profil, quick actions |
| Sidebar | Harta skill-urilor, Problems Archive, Concursuri, Comunitate, Setari |
| Main Content | Recomandari zilnice bazate pe AI, feed de activitate, progres pe skill-uri, shortcut-uri catre sesiunea curenta |
| Right Rail | Streak, dueluri active, obiective zilnice, insight AI, badge-uri recente |

### 5.2 Dashboard Composition

#### Header

- `Global Search`: cauta probleme, concepte, utilizatori, lectii si dueluri
- `Notifications`: invitatii la duel, feedback nou, deblocari, streak risk
- `XP & Level`: afisaj compact premium, sub forma de bara subtila + valoare numerica
- `Profile Switcher`: profil, setari, dark calibration, logout

#### Sidebar

- `Skill Map`
- `Archive`
- `Contests`
- `Arena`
- `Community`
- `Settings`

Sidebar-ul trebuie sa fie compact, cu icoane monocrome si text discret. Starea activa este marcata de un accent cyan subtire, nu prin placi colorate agresiv.

#### Main Content

1. `AI Next Step`
   Recomandare prioritara cu:
   - conceptul urmator
   - motivul recomandarii
   - timpul estimat
   - CTA: `Continue Learning`

2. `Continue Session`
   Card pentru ultima problema, ultima lectie sau ultimul sandbox deschis.

3. `Skill Radar`
   Grafic polar pentru:
   - Algoritmi
   - Structuri de Date
   - Matematica
   - Viteza
   - Acuratete
   - Debugging

4. `Daily Focus`
   Un set de 3 obiective:
   - 1 concept
   - 1 problema
   - 1 revizuire sau duel

5. `Activity Feed`
   Activitate relevanta:
   - noduri deblocate
   - review-uri primite
   - dueluri castigate
   - noi recomandari AI

#### Right Rail

- `Streak Status`
- `Today's XP`
- `Open Duel Invites`
- `Recent Badges`
- `AI Insight`

## 6. Module Design

## 6.1 Learning Paths: Harta Cunoasterii

### Objective

Sa ofere un `Skill Tree` interactiv, memorabil vizual si riguros pedagogic.

### UX Model

- fiecare `Path` reprezinta o macro-domenie: `Fundamente`, `DSA Core`, `Graphs`, `DP`, `Math for CP`
- fiecare `Node` reprezinta un capitol
- fiecare nod are:
  - lectii video
  - explicatii interactive
  - probleme ghidate
  - probleme oficiale
  - criterii de mastery

### Node States

- `Locked`: gri mat, contrast scazut, fara glow
- `Unlocked`: pulse cyan discret, contur fin animat
- `In Progress`: cyan solid + progress ring
- `Mastered`: cyan-alb cu halo subtire si check minimalist

### Interaction Rules

- click pe nod => preview panel cu descriere, prerechizite, durata, recompensa XP
- hover pe legaturi => evidentiaza lantul de dependente
- selectie nod => camera 3D face easing spre cluster
- nodurile recent deblocate primesc o animatie de reveal de 500-800ms

### Chapter Structure

Fiecare capitol contine:

1. `Concept Intro`
2. `Visual Theory`
3. `Guided Walkthrough`
4. `Training Problems`
5. `Checkpoint Assessment`
6. `Mastery Unlock`

### Technical Notes

- `Three.js` pentru harta spatiala si efectul de profunzime
- `Framer Motion` pentru UI overlays si transitions
- `React Three Fiber` este recomandat peste Three.js raw pentru compozitie in React
- pozitionarea nodurilor poate fi generata dintr-un graf orientat aciclic + layout custom per cluster

### Data Model

```ts
type SkillNode = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: "fundamentals" | "data-structures" | "algorithms" | "math";
  difficulty: 1 | 2 | 3 | 4 | 5;
  estimatedMinutes: number;
  xpReward: number;
  prerequisites: string[];
  lessons: LessonRef[];
  exercises: ProblemRef[];
  masteryCriteria: MasteryRule[];
  visualTheme: {
    accentColor: string;
    nodeState: "locked" | "unlocked" | "in_progress" | "mastered";
  };
};
```

## 6.2 Playground & Visualizer

### Role in Product

Acesta este nucleul diferentiator al platformei. Editorul de cod si animatia trebuie sa para doua fatete ale aceluiasi motor cognitiv.

### Shared Layout

- `Left`: problem statement sau scenario config
- `Center`: editor cod
- `Bottom`: console, test results, submission status
- `Right`: cinematic visualizer + timeline + variable inspector

### Mode A: Challenge

Pentru rezolvarea problemelor oficiale:

- statement complet
- exemple
- constrangeri
- butoane `Run`, `Submit`, `Visualize`
- testare pe sample-uri si custom tests
- verdict-uri din Judge Engine

### Mode B: Sandbox

Pentru explorare libera:

- utilizatorul scrie cod fara constrangeri de problema
- selecteaza `vizualizare structura de date`:
  - array
  - stack
  - queue
  - linked list
  - tree
  - heap
  - graph
  - recursion
  - DP table
- poate controla:
  - viteza animatiei
  - step forward/back
  - bookmark pe anumite momente
  - overlays pentru memorie, pointeri, call stack

### Visualizer Experience

Vizualizarea trebuie sa fie:

- clara didactic
- cinematica, nu ludica
- bazata pe timeline si scene

Scena contine:

- structuri desenate geometric
- accent pe mutatii de stare
- highlight pe linii de cod executate
- panou de variabile live
- timeline scrubber

### Trace Pipeline

1. Codul este trimis catre un `Execution Sandbox`.
2. Pentru limbajele suportate, rularea produce:
   - output normal
   - trace de executie structurat
   - snapshots de stare
3. Trace-ul este normalizat intr-un format comun.
4. Frontend-ul reda animatia pe baza evenimentelor.

### Standard Trace Event

```ts
type TraceEvent =
  | { type: "line"; line: number; timestamp: number }
  | { type: "var_set"; scope: string; name: string; value: unknown; timestamp: number }
  | { type: "call_push"; fn: string; args: unknown[]; depth: number; timestamp: number }
  | { type: "call_pop"; fn: string; returnValue: unknown; depth: number; timestamp: number }
  | { type: "ds_op"; structure: "array" | "tree" | "graph" | "heap"; op: string; payload: unknown; timestamp: number };
```

## 6.3 Social Learning & Duel

### Arena: 1v1 Matchmaking

#### Core Experience

- matchmaking pe rating si latenta
- problema sincronizata
- countdown comun
- progresul adversarului vizibil fara cod

#### Opponent Visibility

Jucatorii vad doar:

- status: `reading`, `coding`, `running`, `submitted`
- numarul de sample-uri trecute
- numarul de submit-uri
- timer personal si global

Nu vad:

- codul
- testele custom
- hint-urile private

#### Match Lifecycle

1. Queue
2. Match Found
3. Draft Lobby
4. Problem Reveal
5. Live Coding
6. Judge Resolution
7. Rating Update
8. Replay + Insights

### Community Code Review

Utilizatorii pot publica:

- solutia lor
- animatia executiei
- explicatie text scurta
- intrebarea la care vor feedback

Mentorii si utilizatorii avansati pot raspunde cu:

- comentarii pe timeline
- pointere vizuale
- comparatie intre doua abordari
- sugestii de optimizare

### Moderation Rules

- feedback orientat spre solutie
- reputatie pentru review-uri de calitate
- sistem de raportare discret
- badge special pentru mentori verificati

## 6.4 Dashboard & Gamification

### Principles

Gamification-ul trebuie sa creasca disciplina si claritatea, nu sa transforme produsul intr-un joc zgomotos.

### Mechanics

- `XP` pentru invatare, probleme rezolvate, dueluri, review-uri
- `Level` pentru progres macro
- `Streaks` pentru consistenta zilnica
- `Badges` pentru milestone-uri reale

### Premium Badge Themes

- `Foundations Complete`
- `Binary Search Precision`
- `Graph Navigator`
- `DP Breakthrough`
- `Arena Challenger`
- `Mentor Signal`

Badge-urile trebuie sa fie prezentate ca placute metalice sau insigne tehnice, cu micro-relief si accente subtile, nu ilustratii cartoon.

### Analytics Widgets

- radar skill graph
- heatmap saptamanal
- success rate pe dificultati
- time-to-solve trend
- error pattern clustering

## 7. Backend Architecture

## 7.1 High-Level Topology

```mermaid
flowchart LR
    A["Next.js App"] --> B["API Gateway / BFF"]
    B --> C["Auth Service"]
    B --> D["Learning Service"]
    B --> E["Problem Service"]
    B --> F["Submission Service"]
    B --> G["Arena Service"]
    B --> H["Gamification Service"]
    B --> I["AI Tutor Service"]
    F --> J["Judge Orchestrator"]
    J --> K["Execution Workers (Go/Rust)"]
    K --> L["Trace Processor"]
    G --> M["Realtime Gateway"]
    C --> N["PostgreSQL"]
    D --> N
    E --> N
    F --> N
    H --> N
    I --> N
    G --> O["Redis"]
    M --> O
    H --> O
```

## 7.2 Recommended Service Boundaries

### 1. API Gateway / BFF

- autentificare request-uri
- agregare de date pentru dashboard
- rate limiting
- orchestration pentru client

Poate fi implementat initial cu `Next.js Route Handlers` si extras ulterior intr-un BFF separat daca traficul o cere.

### 2. Auth Service

- email/password
- OAuth
- sesiuni
- device tracking
- roluri: student, mentor, admin

### 3. Learning Service

- skill tree
- capitole
- lectii
- progres pe noduri
- recomandari secventiale

### 4. Problem Service

- statement-uri
- tag-uri
- dificultate
- seturi de teste
- editorials
- versiuni de problema

### 5. Submission Service

- primeste submit-uri
- stocheaza codul
- creeaza job-uri pentru judge
- salveaza verdict-uri si metrici

### 6. Judge Orchestrator

- atribuie job-uri catre workeri
- sandboxing
- limite de timp/memorie
- queueing si retries

### 7. Trace Processor

- transforma output-ul brut de instrumentare in evenimente standardizate
- produce snapshots pentru visualizer
- detecteaza pattern-uri utile pentru AI Tutor

### 8. Arena Service

- matchmaking
- state machine pentru meciuri
- rating
- anti-abandon
- sincronizare realtime

### 9. Gamification Service

- XP
- streak-uri
- badge engine
- daily goals
- leaderboard materialization

### 10. AI Tutor Service

- analizeaza trace-ul
- detecteaza blocaje
- genereaza hint-uri gradate
- explica diferente intre expected si actual

## 7.3 Judge Engine Strategy

### Language Choice

- `Go`: excelent pentru orchestrare, concurenta si operational simplicity
- `Rust`: excelent pentru workeri de executie, izolare si performanta predictibila

### Recommended Split

- `Judge Orchestrator` in `Go`
- `Sandboxed Execution Worker` in `Rust`

Aceasta combinatie ofera:

- operare simpla la nivel de queueing si networking
- siguranta ridicata in izolarea executiei

### Judge Pipeline

1. Utilizatorul trimite `Run` sau `Submit`.
2. Submission Service persista payload-ul in PostgreSQL.
3. Job-ul este pus intr-o coada.
4. Judge Orchestrator aloca worker.
5. Workerul compileaza si executa in sandbox.
6. Se colecteaza:
   - verdict
   - timp
   - memorie
   - output
   - trace
7. Rezultatele sunt publicate ca evenimente si persistate.

### Isolation Layer

- containere efemere
- seccomp/apparmor
- limite stricte CPU/memorie
- retea dezactivata
- filesystem temporar

## 7.4 Realtime Architecture

Use cases realtime:

- dueluri live
- progres adversar
- leaderboards
- notificari
- colaborare in review-uri

Recommended stack:

- `WebSockets` pentru sesiuni persistente
- `Redis` pentru presence, pub/sub si leaderboard caching
- optional `NATS` sau `Kafka` pentru event backbone daca sistemul se extinde

Pentru MVP, `Redis Streams` sau `Pub/Sub` + WebSocket Gateway sunt suficiente.

## 8. AI Tutor Design

## 8.1 Purpose

AI Tutor nu trebuie sa rezolve problema in locul studentului. Rolul lui este sa:

- reduca blocajul
- explice comportamentul executiei
- directioneze atentia catre conceptul gresit

## 8.2 Hint Ladder

Hint-urile trebuie livrate in trepte:

1. `Observation`
   Ex: "vectorul tau nu ramane sortat dupa aceasta operatie"
2. `Focus`
   Ex: "urmareste ce se intampla la indexul i cand i ajunge la n - 1"
3. `Conceptual Nudge`
   Ex: "aici ai nevoie de o stare care sa retina rezultatul optim pana la pozitia curenta"
4. `Strategy Direction`
   Ex: "incearca o formulare de programare dinamica sau prefix sums"

Nu trebuie oferite direct:

- solutia completa
- codul final
- testele ascunse

## 8.3 Tutor Inputs

- codul curent
- trace de executie
- verdict judge
- istoricul submit-urilor
- conceptul activ din path
- skill gaps din profil

## 8.4 Tutor Outputs

- hint textual scurt
- highlight pe linie sau bloc de cod
- overlay vizual pe structura de date
- recomandare de micro-lectie asociata

## 9. Data Architecture

## 9.1 PostgreSQL Domains

### Core Tables

- `users`
- `profiles`
- `learning_paths`
- `skill_nodes`
- `skill_edges`
- `chapters`
- `lessons`
- `problems`
- `problem_tags`
- `test_cases`
- `submissions`
- `submission_results`
- `trace_sessions`
- `arena_matches`
- `arena_match_events`
- `xp_ledger`
- `badges`
- `user_badges`
- `reviews`
- `review_comments`

### Important Relationships

- un `learning_path` are multe `skill_nodes`
- un `skill_node` poate avea multe prerechizite prin `skill_edges`
- un `problem` poate fi legat de mai multe `skill_nodes`
- un `submission` apartine unui `user` si unei `problem`
- un `trace_session` poate fi generat de `sandbox` sau `challenge`

## 9.2 Redis Usage

Redis este folosit pentru:

- leaderboard-uri ordonate
- matchmaking queue
- prezenta utilizatorilor
- session state pentru dueluri live
- rate limiting
- cache pentru dashboard aggregates

## 10. Frontend Architecture

## 10.1 Stack

- `Next.js` cu `App Router`
- `TypeScript`
- `Tailwind CSS`
- `Framer Motion`
- `Three.js` prin `React Three Fiber`
- `Monaco Editor`
- `TanStack Query` pentru data fetching
- `Zustand` pentru UI state local complex
- `Socket.IO` sau `native WebSocket client` pentru realtime

## 10.2 Suggested App Structure

```txt
src/
  app/
    (marketing)/
    (platform)/
      dashboard/
      paths/
      problems/
      playground/
      arena/
      community/
      settings/
    api/
  components/
    layout/
    dashboard/
    paths/
    playground/
    arena/
    community/
    charts/
    ui/
  features/
    auth/
    learning/
    problems/
    submissions/
    visualizer/
    arena/
    gamification/
    ai-tutor/
  lib/
    api/
    realtime/
    utils/
    constants/
  styles/
  types/
```

## 10.3 State Strategy

- `server components` pentru date stabile si SEO relevant
- `client components` pentru editor, visualizer, 3D map, duel live state
- `TanStack Query` pentru cache server state
- `Zustand` pentru:
  - editor UI state
  - animation controls
  - timeline cursor
  - selected node in skill map

## 11. UI Guidelines

## 11.1 Visual Language

Directie: `precision tool for elite learners`

- fundaluri intunecate sau neutre controlate
- contraste clare
- cyan ca accent principal
- fara supraaglomerare cromatica

### Palette

- `Background`: charcoal, graphite, slate neutral
- `Primary Accent`: cyan electric controlat
- `Success`: desaturated mint
- `Warning`: amber muted
- `Danger`: soft red tehnic

## 11.2 Typography

- `Inter` pentru UI
- `JetBrains Mono` pentru cod

Ierarhia trebuie sa fie riguroasa:

- heading-uri scurte
- densitate informationala mare
- spatiere coerenta
- fara bannere gigantice nejustificate

## 11.3 Motion

Motion-ul trebuie sa exprime precizie, nu exuberanta.

- tranzitii de 180-280ms pentru UI
- easing fluid pentru focus changes
- puls discret pentru nodurile deblocate
- camera easing in skill map
- timeline scrubbing foarte responsiv

## 11.4 Component Style

- carduri subtiri, bine delimitate
- umbre minime
- borduri soft
- iconografie line-based
- suprafete curate

## 11.5 Do / Don't

### Do

- foloseste grid-uri curate
- prioritizare vizuala prin contrast si spacing
- afiseaza date relevante si rationale AI
- mentine sentimentul de laborator profesional

### Don't

- nu folosi confetti, gradienti stridenti sau ilustratii juvenile
- nu transforma dashboard-ul intr-un joc mobil
- nu aglomera main content cu 8-10 widget-uri egale ca importanta

## 12. Security and Reliability

- sandbox strict pentru executia codului
- versionare pentru probleme si teste
- audit trail pentru rating updates
- anti-cheat pentru dueluri
- logare structurata
- observability cu metrics + traces
- retry policy pentru judge jobs

## 13. Phased Delivery Roadmap

## Phase 1: MVP

- autentificare si profil
- dashboard de baza
- un `Learning Path` complet
- archive de probleme
- `Challenge Mode`
- judge engine minim
- trace pentru structuri simple
- XP, level, streak

## Phase 2: Differentiation

- `Sandbox`
- vizualizari avansate
- AI Tutor cu hint ladder
- skill map 3D
- radar analytics

## Phase 3: Community & Competition

- dueluri realtime
- matchmaking
- community reviews
- reputatie pentru mentori
- leaderboard live

## Phase 4: Scale

- multi-language judge
- recomendari AI mai bune
- replay-uri complete de meci
- analytics predictive pentru invatare

## 14. Recommended MVP Priorities

Daca produsul trebuie lansat rapid, ordinea corecta este:

1. `Dashboard`
2. `Learning Paths`
3. `Challenge Playground`
4. `Judge Engine`
5. `Trace Visualizer` pentru subset limitat
6. `Gamification Core`
7. `AI Tutor`
8. `Arena`
9. `Community Review`

## 15. Executive Summary

`Codex` trebuie construit ca o platforma in care:

- invatarea are o structura explicita
- practica are feedback riguros
- executia poate fi vazuta si inteleasa
- competitia este eleganta si controlata
- AI-ul accelereaza intelegerea, nu o substituie

Formula castigatoare este:

`Codeforces rigor + cinematic execution insight + premium professional interface`

Aceasta combinatie ofera un produs diferentiat, scalabil si foarte memorabil pentru studentii care vor performanta reala in algoritmica.
