import type {PrimaryCycle} from '../types/gimcamatica';

export interface FivePracticeStep {
  step: number;
  name: string;
  timing: string;
  goal: string;
  teacherActions: string[];
  classroomPhrases: string[];
  avoidTip: string;
}

export interface ClassroomRoutine {
  id: string;
  name: string;
  origin: string;
  duration: string;
  cycles: PrimaryCycle[];
  purpose: string;
  steps: string[];
  exampleByCycle: Record<PrimaryCycle, string>;
  goldenRule: string;
}

export interface ManipulativeCpaGuide {
  id: string;
  name: string;
  cycles: PrimaryCycle[];
  mathConcepts: string;
  concreteStage: string;
  pictorialStage: string;
  abstractStage: string;
  bridgeQuestion: string;
  commonPitfall: string;
}

export interface FormativeRubricDimension {
  id: string;
  dimension: string;
  curriculumLink: string;
  starting: string;
  developing: string;
  consolidated: string;
}

export interface TeacherQuestionCategory {
  id: string;
  moment: string;
  intention: string;
  questions: string[];
}

export interface RichSessionPhase {
  step: number;
  name: string;
  minutes: string;
  percentage: number;
  focus: string;
  teacherRole: string[];
  studentRole: string[];
  appToolTip: string;
}

export const FIVE_PRACTICES_CONVERSATION: FivePracticeStep[] = [
  {
    step: 1,
    name: 'Anticipar',
    timing: 'Abans de la sessió (5 min)',
    goal: 'Resoldre el problema com ho farien els alumnes per preveure estratègies vàlides i errors habituals.',
    teacherActions: [
      'Resol el repte de dues o tres maneres diferents (manipulativa, visual i numèrica).',
      'Identifica on es poden encallar i prepara una pregunta de desbloqueig sense revelar el camí.',
      'Consulta la «Guia docent de conversa» del repte al Taller abans d’entrar a l’aula.',
    ],
    classroomPhrases: [
      '«Si un equip prova de sumar totes les dades sense llegir la relació, els demanaré que m’ho expliquin amb blocs.»',
      '«Quin serà el pas pont entre el dibuix de barres i la multiplicació?»',
    ],
    avoidTip: 'Evita improvisar la posada en comú: sense anticipació, la conversa acaba sent una correcció lineal.',
  },
  {
    step: 2,
    name: 'Monitorar',
    timing: 'Durant l’exploració en grups (15–20 min)',
    goal: 'Circular per l’aula observant, escoltant i anotant quines estratègies reals estan sorgint.',
    teacherActions: [
      'Porta un full ràpid de registre amb 3–4 estratègies previstes i anota quin grup fa servir cadascuna.',
      'Fes preguntes curtes per entendre el raonament abans d’intervenir o corregir.',
      'Mantén el ritme: si un grup acaba molt aviat, ofereix-li el repte «Vols anar més enllà? (Sostre alt)».',
    ],
    classroomPhrases: [
      '«Expliqueu-me què representa aquest dibuix abans de dir-me el número final.»',
      '«Veig que heu provat un primer intent i no quadrava. Què us ha ensenyat aquell intent?»',
    ],
    avoidTip: 'Evita validar o corregir immediatament («molt bé» / «està malament»); retorna la responsabilitat al grup.',
  },
  {
    step: 3,
    name: 'Seleccionar',
    timing: 'Últims 3 minuts del treball en grup',
    goal: 'Triar 2 o 3 produccions concretes que facin visible la idea matemàtica clau de la sessió.',
    teacherActions: [
      'Avisa amb antelació els grups seleccionats perquè preparin una explicació breu i clara.',
      'Inclou estratègies accessibles (manipulatives o visuals) i alguna de més sintètica o simbòlica.',
      'Si un error productiu ha aparegut a mitja classe, demana permís per analitzar-lo com a «pista col·lectiva».',
    ],
    classroomPhrases: [
      '«M’agradaria que d’aquí a dos minuts sortiu a explicar com heu fet la taula, sense esborrar els intents previs.»',
      '«Aquest camí que heu descartat ens ajudarà molt a entendre per què cal vigilar les cantonades repetides.»',
    ],
    avoidTip: 'No cal que surtin tots els grups a la pissarra: una desfilada de 6 resolucions idèntiques fa perdre l’atenció.',
  },
  {
    step: 4,
    name: 'Seqüenciar',
    timing: 'Inici de la posada en comú (5 min)',
    goal: 'Ordenar les intervencions de manera intencionada perquè tota la classe pugui seguir el fil.',
    teacherActions: [
      'Comença per la representació més concreta, visual o majoritària perquè tothom entri a la conversa.',
      'Continua amb una estratègia intermèdia (taula, trossejat, model de barres) que organitzi el pensament.',
      'Tanca amb la via més eficient o generalitzable, deixant totes les produccions visibles alhora a la pissarra.',
    ],
    classroomPhrases: [
      '«Primer mirarem el dibuix del Grup A per assegurar-nos que tothom veu la situació; després el compararem amb la taula del Grup B.»',
    ],
    avoidTip: 'Evita treure primer el grup més ràpid o més abstracte: silencia la resta i inhibeix altres camins vàlids.',
  },
  {
    step: 5,
    name: 'Connectar',
    timing: 'Nucli de la posada en comú (10 min)',
    goal: 'Ajudar l’alumnat a veure relacions entre estratègies diferents i consolidar l’aprenentatge matemàtic.',
    teacherActions: [
      'Fes explícit on apareixen les mateixes quantitats en dues resolucions aparentment diferents.',
      'Convida altres alumnes a reformular amb les seves paraules l’estratègia d’un company.',
      'Posa nom a l’estratègia utilitzada al final i pregunta en quin altre problema serviria.',
    ],
    classroomPhrases: [
      '«On veieu aquest “× 4” del càlcul del Grup C dins del dibuix que ha fet el Grup A?»',
      '«En què s’assemblen aquests dos camins i en què es diferencien? Quin seria més còmode si hi hagués 50 peces?»',
      '«Algú pot explicar amb les seves paraules per què funciona la idea que acaba de dir la Martina?»',
    ],
    avoidTip: 'No tanquis la sessió sense explicitar la connexió: la màgia didàctica passa quan els camins dialoguen entre si.',
  },
];

export const CLASSROOM_ROUTINES: ClassroomRoutine[] = [
  {
    id: 'notice-wonder',
    name: 'Observo i em pregunto (Notice & Wonder)',
    origin: 'NCTM · Annie Fetter',
    duration: '5–8 min',
    cycles: ['CI', 'CM', 'CS'],
    purpose: 'Desactivar l’impuls de «caçar números i operar» i donar veu a tot l’alumnat abans de mostrar la pregunta.',
    steps: [
      'Projecta la situació en Fase 1 (sense nombres ni pregunta) amb el Mode Pissarra de l’app.',
      'Dona 1 minut de silenci individual per pensar dues coses: què observo i què em pregunto.',
      'Recull aportacions a la pissarra en dues columnes sense jutjar-les ni descartar-les.',
      'Mostra les dades (Fase 2) i observa quines preguntes de la classe coincideixen amb el repte complet (Fase 3).',
    ],
    exampleByCycle: {
      CI: '«En una safata hi ha galetes de xocolata i galetes de civada. Alguns infants en mengen al pati.» → Què observes? Què podries preguntar?',
      CM: '«Dos equips d’una cursa d’orientació recorren trams diferents abans d’arribar al parc.» → Quines dades ens farien falta per saber qui ha caminat més?',
      CS: 'Mostra només una graella de marcs de píxels LED (3×3, 4×4, 5×5) sense text i pregunta què creix i què es manté fix.',
    },
    goldenRule: 'Cap resposta d’«Observo» és massa simple: validar observacions bàsiques obre la porta a l’alumnat més insegur.',
  },
  {
    id: 'wodb',
    name: 'Quin sobra? (Which One Doesn’t Belong?)',
    origin: 'Christopher Danielson · CESIRE',
    duration: '8–10 min',
    cycles: ['CI', 'CM', 'CS'],
    purpose: 'Entrenar l’argumentació, el vocabulari matemàtic precís i el respecte per múltiples respostes vàlides.',
    steps: [
      'Mostra un quadre de 2×2 amb quatre nombres, figures geomètriques, fraccions o gràfics.',
      'Explica la regla: cadascun dels 4 elements pot sobrar si dones un motiu matemàtic cert.',
      'Primer pensament individual (1 min), després contrast en parella i posada en comú buscant motius per als 4 quadrants.',
      'Recull el vocabulari precís que sorgeix (parell, múltiple, simètric, àrea, fracció equivalent...).',
    ],
    exampleByCycle: {
      CI: 'Nombres: 9 · 16 · 25 · 43 (9 té una xifra; 16 és parell; 25 acaba en 5; 43 no és un quadrat o no té suma de xifres concreta).',
      CM: 'Figures: quadrat · rectangle · triangle equilàter · cercle (nombre de costats, angles rectes, línies corbes, simetria).',
      CS: 'Fraccions/expressions: 1/2 · 2/4 · 3/6 · 3/4 (equivalents a la meitat, numerador parell, denominador múltiple de 4, major que 0,5).',
    },
    goldenRule: 'No busquem «la resposta bona», sinó un argument que convenci la resta de la classe.',
  },
  {
    id: 'number-talks',
    name: 'Xerrades numèriques (Number Talks)',
    origin: 'Sherry Parrish · Jo Boaler (YouCubed)',
    duration: '10 min',
    cycles: ['CI', 'CM', 'CS'],
    purpose: 'Desenvolupar sentit numèric, flexibilitat de càlcul mental i capacitat de representar estratègies alienes.',
    steps: [
      'Escriu una operació en horitzontal (mai en vertical) o mostra una targeta de punts breument.',
      'L’alumnat calcula mentalment sense llapis i posa el polze al pit quan té una resposta (i més dits si té més estratègies).',
      'Recull primer totes les respostes diferents a la pissarra sense dir quina és correcta.',
      'Demana voluntaris per defensar el seu camí mentre tu el representes visualment (recta buida, descomposició, àrea).',
    ],
    exampleByCycle: {
      CI: 'Targetes de punts o sumes com 8 + 7 (fer el 10: 8 + 2 + 5; dobles: 7 + 7 + 1).',
      CM: '18 × 5 (fer 20 × 5 − 2 × 5; o meitat i doble: 9 × 10; o 10 × 5 + 8 × 5).',
      CS: '25% de 84 o 4,8 + 3,75 (descomposició decimal, compensació o fraccions equivalents).',
    },
    goldenRule: 'El gest discret del polze al pit elimina la pressió de les mans aixecades i dona temps real per pensar.',
  },
  {
    id: 'numberless',
    name: 'Problemes sense nombres (Numberless Problems)',
    origin: 'Brian Bushart · NCTM',
    duration: '10–15 min',
    cycles: ['CI', 'CM', 'CS'],
    purpose: 'Ajudar a comprendre l’estructura relacional del problema abans que els números bloquegin o precipitin el càlcul.',
    steps: [
      'Llegeix una història quotidiana on s’han substituït les quantitats per paraules com «alguns», «més que» o «la meitat».',
      'Pregunta: Què està passant aquí? Qui en té més? La quantitat final serà més gran o més petita que la inicial?',
      'Introdueix els nombres d’un en un i comprova com canvia la representació (barres o manipulatius).',
      'Finalment, formula la pregunta i estima un resultat raonable abans de calcular.',
    ],
    exampleByCycle: {
      CI: '«La Berta tenia uns quants cromos. Al pati n’ha regalat alguns al seu amic i ara encara n’hi queden.»',
      CM: '«Hem repartit unes caixes de llibres iguals entre les classes de Cicle Mitjà i n’han sobrat alguns.»',
      CS: '«Una botiga rebaixa el preu d’una motxilla. Després del descompte, coneixem quant hem pagat.»',
    },
    goldenRule: 'El Mode Pissarra d’aquesta app genera automàticament la versió sense nombres de qualsevol repte.',
  },
  {
    id: 'esti-mysteries',
    name: 'Esti-Misteris (Estimació amb pistes)',
    origin: 'Steve Wyborney',
    duration: '8–12 min',
    cycles: ['CI', 'CM', 'CS'],
    purpose: 'Combinar l’estimació visual (estratègia 9) amb propietats numèriques (múltiples, parells, intervals) i revisió de conjectures.',
    steps: [
      'Mostra un pot transparent ple d’objectes (o una imatge) i demana una primera estimació escrita.',
      'Revela 4 pistes numèriques progressives que acoten el nombre (p. ex. «és menor que 60», «és múltiple de 5», «les xifres sumen 9»).',
      'Després de cada pista, l’alumnat revisa si manté o ajusta la seva estimació justificant per què.',
      'Comprova el recompte real agrupant de 10 en 10 per reforçar el valor posicional.',
    ],
    exampleByCycle: {
      CI: 'Pot amb 24 policubs. Pistes: més de 15, menys de 30, és parell, té un 4 a les unitats.',
      CM: 'Pot amb 75 bales. Pistes: entre 50 i 100, múltiple de 5, és senar, no acaba en 55 ni 65, múltiple de 3.',
      CS: 'Pot amb 144 peces. Pistes: nombre quadrat perfecte entre 100 i 200, múltiple de 4 i de 9.',
    },
    goldenRule: 'Canviar d’estimació quan arriba informació nova no és equivocar-se: és pensar matemàticament.',
  },
];

export const MANIPULATIVE_CPA_GUIDES: ManipulativeCpaGuide[] = [
  {
    id: 'policubs',
    name: 'Policubs i blocs encaixables',
    cycles: ['CI', 'CM', 'CS'],
    mathConcepts: 'Sumes i restes, dobles/meitats, comparació («més que»), patrons de creixement, àrea i volum.',
    concreteStage: 'Construir dues torres físiques per comparar quantes peces falten o encaixar peces de colors per veure patrons.',
    pictorialStage: 'Dibuixar barres de quadradets en paper quadriculat conservant la proporció de cada torre.',
    abstractStage: 'Traduir les torres a expressions numèriques (p. ex. 12 − 7 = 5 o patró 2n + 1).',
    bridgeQuestion: 'Com dibuixaries al full aquestes dues torres de policubs perquè algú que no les té ho entengui?',
    commonPitfall: 'Deixar que el material es quedi només en joc lliure sense demanar el pas explícit al dibuix i al registre numèric.',
  },
  {
    id: 'reglets',
    name: 'Reglets de Cuisenaire',
    cycles: ['CI', 'CM', 'CS'],
    mathConcepts: 'Descomposició del 10, commutativitat, fraccions com a relació, múltiples i proporcions.',
    concreteStage: 'Fer trens equivalents de la mateixa longitud (ex. el reglet del 10 format per 6 + 4 o per dos de 5).',
    pictorialStage: 'Representar els trens com a model de barres (part-part-tot) amb etiquetes numèriques.',
    abstractStage: 'Escriure igualtats equivalents (6 + 4 = 10; 1/2 de 10 = 5; 3 × 4 = 12).',
    bridgeQuestion: 'Si el reglet marró valgués 1 unitat, quina fracció representaria el reglet rosa?',
    commonPitfall: 'Assignar sempre el valor 1 al reglet blanc: a Cicle Mitjà i Superior canviar la unitat obre una mina per a fraccions.',
  },
  {
    id: 'multibase',
    name: 'Blocs multibase (unitats, desenes, centenes)',
    cycles: ['CI', 'CM'],
    mathConcepts: 'Sistema decimal, reagrupaments en sumes/restes, multiplicació per àrea i divisió amb residu.',
    concreteStage: 'Canviar físicament 1 barra de desena per 10 cubs unitat quan cal repartir o restar.',
    pictorialStage: 'Esquematitzar quadrats (100), ratlles (10) i punts (1) per calcular ràpidament sense el material a taula.',
    abstractStage: 'Connectar cada canvi amb les xifres de l’algoritme o el càlcul per descomposició.',
    bridgeQuestion: 'Per què hem hagut de trencar una barra de 10 abans de repartir en 4 grups iguals?',
    commonPitfall: 'Utilitzar els blocs només per «comptar d’un en un» en lloc de potenciar el valor posicional i els agrupaments de 10.',
  },
  {
    id: 'recta-buida',
    name: 'Recta numèrica buida',
    cycles: ['CI', 'CM', 'CS'],
    mathConcepts: 'Salts sumatius i subtractius, diferències, temps (hores i minuts), decimals i fraccions.',
    concreteStage: 'Caminar sobre una cinta mètrica a terra o moure una fitxa fent salts de 10, 5 o 1.',
    pictorialStage: 'Dibuixar una línia lliure anotant només els punts clau i els arcs dels salts (ex. +10, +10, +3).',
    abstractStage: 'Sintetitzar els salts en operacions mentals encadenades o càlculs d’intervals horaris.',
    bridgeQuestion: 'Quin salt gran pots fer primer per arribar a una desena rodona o a l’hora en punt?',
    commonPitfall: 'Voler que la recta buida estigui dibuixada a escala perfecta: és un croquis mental, només cal respectar l’ordre i la proporció aproximada.',
  },
  {
    id: 'murs-fraccions',
    name: 'Murs i cercles de fraccions',
    cycles: ['CM', 'CS'],
    mathConcepts: 'Fraccions equivalents, comparació, suma/resta amb denominador diferent i connexió amb percentatges.',
    concreteStage: 'Superposar peces d’1/4 i 1/8 sobre 1/2 per comprovar físicament l’equivalència.',
    pictorialStage: 'Dibuixar tires rectangulars dividides en parts iguals alineades verticalment.',
    abstractStage: 'Deduir la regla d’equivalència (1/2 = 2/4 = 4/8 = 50%) i operar amb sentit.',
    bridgeQuestion: 'Quantes peces d’1/6 necessites per cobrir exactament el mateix espai que 2/3?',
    commonPitfall: 'Treballar només amb cercles («pizzes»): les tires rectangulars faciliten molt més veure equivalències i passar a la recta numèrica.',
  },
  {
    id: 'geopla',
    name: 'Geoplà i trames de punts',
    cycles: ['CI', 'CM', 'CS'],
    mathConcepts: 'Polígons, simetria, descomposició de figures (trossejar), perímetre vs. àrea i coordenades.',
    concreteStage: 'Construir formes amb gomes elàstiques i comptar unitats quadrades i segments de contorn.',
    pictorialStage: 'Traslladar la figura a paper puntejat o quadriculat marcant els talls en rectangles i triangles.',
    abstractStage: 'Establir fórmules d’àrea i perímetre a partir de la descomposició comprovada.',
    bridgeQuestion: 'Pots construir dues figures diferents que tinguin exactament la mateixa àrea però perímetres diferents?',
    commonPitfall: 'Confondre el nombre de claus (punts) que toca la goma amb la longitud del costat (espais entre claus).',
  },
  {
    id: 'balanca',
    name: 'Balança de plats (i gots/fitxes)',
    cycles: ['CI', 'CM', 'CS'],
    mathConcepts: 'Significat relacional del signe «=», suposició de problema resolt, massa i pre-àlgebra.',
    concreteStage: 'Equilibrar una caixa tancada + 3 fitxes amb 11 fitxes a l’altre plat i treure 3 fitxes de cada banda alhora.',
    pictorialStage: 'Dibuixar els dos plats de la balança tatxant el mateix pes a esquerra i dreta.',
    abstractStage: 'Escriure la igualtat □ + 3 = 11 → □ = 8 (i a 6è, introduir la lletra x amb sentit).',
    bridgeQuestion: 'Què podem treure o afegir als dos plats alhora sense que la balança perdi l’equilibri?',
    commonPitfall: 'Deixar consolidar la idea que el signe «=» vol dir «aquí ve el resultat» en lloc d’«equilibri entre dues bandes».',
  },
];

export const FORMATIVE_RUBRIC_DIMENSIONS: FormativeRubricDimension[] = [
  {
    id: 'comprendre',
    dimension: '1. Comprensió i representació',
    curriculumLink: 'CE1 · CE6 (Decret 175/2022)',
    starting: 'Opera ràpidament amb els números que veu sense relatar la situació ni identificar què busca.',
    developing: 'Explica la situació amb les seves paraules i identifica dades rellevants amb suport visual o preguntes.',
    consolidated: 'Representa la situació (dibuix, esquema, taula o manipulatius) i distingeix dades, relacions i pregunta.',
  },
  {
    id: 'planificar',
    dimension: '2. Elecció i flexibilitat d’estratègia',
    curriculumLink: 'CE2 (Decret 175/2022)',
    starting: 'Es bloqueja si no reconeix una operació directa o repeteix el mateix intent sense ajustar-lo.',
    developing: 'Aplica una estratègia suggerida (taula, tempteig, trossejar) i accepta reconduir-la quan rep una pista.',
    consolidated: 'Tria amb criteri una estratègia, la canvia si veu que no avança i pot imaginar una segona via.',
  },
  {
    id: 'comunicar',
    dimension: '3. Comunicació i argumentació',
    curriculumLink: 'CE4 · CE7 (Decret 175/2022)',
    starting: 'Només escriu un número aïllat sense unitats ni rastre del procediment seguit.',
    developing: 'Mostra els càlculs ordenats i explica oralment què ha fet quan se li pregunta.',
    consolidated: 'Justifica per què el seu camí funciona usant esquemes, unitats i vocabulari precís; escolta i contrasta altres vies.',
  },
  {
    id: 'revisar',
    dimension: '4. Comprovació i metacognició',
    curriculumLink: 'CE2 · CE8 (Decret 175/2022)',
    starting: 'Dona el problema per acabat en obtenir un resultat encara que sigui absurd en el context.',
    developing: 'Revisa els càlculs si se li demana i comprova si ha respost exactament la pregunta.',
    consolidated: 'Estima la raonabilitat del resultat, verifica totes les condicions i identifica què ha après per a nous reptes.',
  },
];

export const TEACHER_QUESTION_BANK: TeacherQuestionCategory[] = [
  {
    id: 'arrencar',
    moment: 'Per arrencar sense bloqueig',
    intention: 'Activar la comprensió abans de fer cap càlcul.',
    questions: [
      'Com explicaries aquesta història a algú de casa sense dir encara cap número?',
      'Què sabem segur i què ens falta descobrir?',
      'Pots provar de construir o dibuixar un cas més petit per veure com funciona?',
      'Abans de calcular: la resposta serà més gran o més petita que aquesta dada? Per què?',
    ],
  },
  {
    id: 'desbloquejar',
    moment: 'Per desbloquejar sense donar la resposta',
    intention: 'Acompanyar la frustració productiva (Building Thinking Classrooms / CESIRE).',
    questions: [
      'Què has provat fins ara i què t’ha ensenyat aquest intent?',
      'Hi ha alguna dada de l’enunciat que encara no hagis fet servir?',
      'Quin material o esquema (taula, barres, recta, policubs) et podria ajudar a veure-ho clar?',
      'Si guardem aquesta idea un moment, quina altra estratègia de la caixa d’eines podríem provar?',
    ],
  },
  {
    id: 'convencer',
    moment: 'Per fer argumentar i convèncer (NRICH)',
    intention: 'Passar de «m’ha donat 18» a una justificació matemàtica sòlida.',
    questions: [
      'Com convenceries un company que dubta que la teva resposta és segura?',
      'On es veu aquesta operació dins del dibuix o dels blocs que has fet servir?',
      'Com saps que no t’has deixat cap possibilitat ni n’has comptat cap dues vegades?',
      'Aquesta resposta compleix totes les condicions del problema alhora?',
    ],
  },
  {
    id: 'estendre',
    moment: 'Per estendre i generalitzar (Sostre alt)',
    intention: 'Obrir sostre alt a qui ja ha trobat una primera solució.',
    questions: [
      'Pots trobar una segona manera diferent d’arribar al mateix resultat i comprovar-lo?',
      'Què passaria si dobléssim la quantitat inicial o canviéssim aquesta condició?',
      'Si en comptes de 5 elements n’hi hagués 50, el teu mètode continuaria sent pràctic? Com l’escurçaries?',
      'T’atreveixes a inventar un repte semblant per a un altre equip i comprovar que té solució?',
    ],
  },
];

export const RICH_SESSION_TIMELINE: RichSessionPhase[] = [
  {
    step: 1,
    name: 'Llançament · Observo i em pregunto',
    minutes: '10 min',
    percentage: 17,
    focus: 'Garantir que tota la classe entén el context abans de repartir fitxes ni calcular.',
    teacherRole: [
      'Projecta el repte en Fase 1 (sense nombres) i després Fase 2 (dades) al Mode Pissarra.',
      'Recull observacions i preguntes sense validar-les encara.',
      'Presenta els materials manipulatius disponibles a l’abast de tothom.',
    ],
    studentRole: [
      'Observa, imagina la situació i verbalitza què està passant.',
      'Formula preguntes matemàtiques possibles i estima ordres de magnitud.',
    ],
    appToolTip: 'Fes servir el Mode Pissarra en 3 fases (1. Observo → 2. Dades → 3. Repte complet).',
  },
  {
    step: 2,
    name: 'Exploració en parelles o trios + bastides',
    minutes: '25 min',
    percentage: 42,
    focus: 'Treball actiu en petits grups (idealment en superfícies verticals o fulls grans compartits).',
    teacherRole: [
      'Circula i monitora anotant quines estratègies sorgeixen (Pràctica 2 de Smith & Stein).',
      'Ofereix pistes esglaonades o la Porta Baixa només quan el bloqueig deixa de ser productiu.',
      'Entrega el repte de Sostre Alt («Vols anar més enllà?») als equips que resolguin aviat.',
    ],
    studentRole: [
      'Manipula, dibuixa, organitza taules o tempteja de manera ordenada.',
      'Explica al seu company per què fa cada pas i comprova si el resultat té sentit.',
    ],
    appToolTip: 'Imprimeix fitxes A4 amb Pista 1, Manipulatius i Sostre alt activats, o genera un Dossier Multinivell.',
  },
  {
    step: 3,
    name: 'Conversa matemàtica i connexió d’estratègies',
    minutes: '15 min',
    percentage: 25,
    focus: 'Comparar 2 o 3 camins seleccionats i seqüenciats (de més visual a més sintètic).',
    teacherRole: [
      'Dona veu primer a l’estratègia més accessible i deixa les produccions visibles en paral·lel.',
      'Formula preguntes de connexió: «On veieu aquest número en l’altre dibuix?».',
      'Sistematitza i posa nom a l’estratègia i al procés curricular treballat.',
    ],
    studentRole: [
      'Presenta el seu raonament i escolta activament altres camins.',
      'Troba semblances i diferències entre estratègies i planteja preguntes als companys.',
    ],
    appToolTip: 'Obre la «Guia docent» al Mode Pissarra per tenir a mà errors habituals i la pregunta per convèncer.',
  },
  {
    step: 4,
    name: 'Tancament metacognitiu i transferència',
    minutes: '10 min',
    percentage: 16,
    focus: 'Consolidar què hem après del procés (no només el número final) i connectar-ho amb futurs reptes.',
    teacherRole: [
      'Convida a completar el bloc d’autoavaluació i «Una altra manera» al peu de la fitxa A4.',
      'Pregunta: «Quina eina t’emportes d’avui que et servirà en un altre problema?».',
    ],
    studentRole: [
      'Valora com ha pensat, registra una segona via o comprova el resultat.',
      'Identifica un error que l’ha ajudat a entendre millor el problema.',
    ],
    appToolTip: 'Activa l’opció «Autoavaluació metacognitiva i 2a via» al Pas 2 (Fitxa A4) del Taller.',
  },
];
