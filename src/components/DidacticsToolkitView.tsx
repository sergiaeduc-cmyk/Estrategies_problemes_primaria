import React, {useState} from 'react';
import {
  Blocks,
  Check,
  ClipboardCheck,
  Clock,
  Copy,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import {
  CLASSROOM_ROUTINES,
  FIVE_PRACTICES_CONVERSATION,
  FORMATIVE_RUBRIC_DIMENSIONS,
  MANIPULATIVE_CPA_GUIDES,
  RICH_SESSION_TIMELINE,
  TEACHER_QUESTION_BANK,
} from '../data/didacticsData';
import {PRIMARY_CYCLES} from '../data/gimcamaticaData';
import type {PrimaryCycle} from '../types/gimcamatica';

type DidacticsTab = 'practices' | 'routines' | 'cpa' | 'assessment' | 'session';

const DIDACTICS_TABS: {id: DidacticsTab; label: string; shortMeta: string}[] = [
  {id: 'practices', label: '5 Pràctiques de conversa', shortMeta: 'Smith & Stein'},
  {id: 'routines', label: 'Rutines d’aula', shortMeta: '5–15 min'},
  {id: 'cpa', label: 'Materials manipulatius (CPA)', shortMeta: 'Concret → Abstracte'},
  {id: 'assessment', label: 'Avaluació formativa', shortMeta: 'Pauta i preguntes'},
  {id: 'session', label: 'Sessió rica de 60 min', shortMeta: 'Estructura d’aula'},
];

export const DidacticsToolkitView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DidacticsTab>('practices');
  const [routineCycle, setRoutineCycle] = useState<PrimaryCycle>('CM');
  const [cpaCycleFilter, setCpaCycleFilter] = useState<PrimaryCycle | 'all'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard write errors cleanly
    }
  };

  const filteredCpaGuides =
    cpaCycleFilter === 'all'
      ? MANIPULATIVE_CPA_GUIDES
      : MANIPULATIVE_CPA_GUIDES.filter((g) => g.cycles.includes(cpaCycleFilter));

  return (
    <div className="space-y-6">
      {/* Header & 5-pillar interactive selector */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-5">
        <div className="max-w-3xl space-y-1.5">
          <div className="text-xs font-semibold text-teal-800">
            Didàctica pràctica de la matemàtica · Educació Primària (1r a 6è)
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Fonament i guies d’aula per ensenyar matemàtiques amb sentit
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Cinc eines aplicables directament a classe, basades en el CESIRE-CREAMAT, NRICH Maths, YouCubed, l’NCTM i les 5 pràctiques de conversa matemàtica de Smith i Stein.
          </p>
        </div>

        {/* Clean segmented 5-pillar navigation */}
        <div
          role="tablist"
          aria-label="Seccions de didàctica a l’aula"
          className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          {DIDACTICS_TABS.map((tab, idx) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  isActive
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-teal-300 hover:bg-white'
                }`}
              >
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive ? 'text-teal-100' : 'text-slate-400'
                  }`}
                >
                  0{idx + 1} · {tab.shortMeta}
                </span>
                <span className="mt-0.5 text-xs font-semibold leading-snug">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB 1: The 5 Practices for Orchestrating Productive Mathematics Discussions */}
      {activeTab === 'practices' && (
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="max-w-3xl space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
                <MessageSquare className="h-4 w-4 shrink-0" />
                <span>Margaret S. Smith &amp; Mary Kay Stein (NCTM)</span>
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                Les 5 pràctiques per gestionar una conversa matemàtica productiva
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                Com passar d’una correcció mecànica a la pissarra a una posada en comú on l’alumnat compara estratègies, detecta connexions i aprèn dels altres camins.
              </p>
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              Anticipar → Monitorar → Seleccionar → Seqüenciar → Connectar
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {FIVE_PRACTICES_CONVERSATION.map((item) => (
              <article
                key={item.step}
                className="grid grid-cols-1 gap-4 py-5 first:pt-1 last:pb-1 lg:grid-cols-12"
              >
                <div className="lg:col-span-4 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                    <span className="font-bold text-teal-800">Pràctica 0{item.step}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.timing}</span>
                  </div>
                  <h4 className="font-display text-lg font-bold text-slate-900">
                    {item.name}
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-600">{item.goal}</p>
                  <p className="pt-1.5 text-[11px] leading-relaxed text-amber-900">
                    <span className="font-semibold">Error a evitar: </span>
                    {item.avoidTip}
                  </p>
                </div>

                <div className="lg:col-span-4 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-900">Què fa el docent</div>
                  <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
                    {item.teacherActions.map((act, idx) => (
                      <li key={idx}>{act}</li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-4 space-y-2">
                  <div className="text-xs font-semibold text-slate-900">Frases d’aula llestes per dir</div>
                  <div className="space-y-2">
                    {item.classroomPhrases.map((phrase, idx) => {
                      const copyKey = `practice-${item.step}-${idx}`;
                      const isCopied = copiedId === copyKey;
                      return (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-800"
                        >
                          <span>{phrase}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(copyKey, phrase.replace(/[«»]/g, ''))}
                            title="Copiar frase"
                            className="shrink-0 rounded p-1 text-slate-400 hover:bg-white hover:text-teal-800"
                          >
                            {isCopied ? (
                              <Check className="h-3.5 w-3.5 text-teal-700" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* TAB 2: Short Classroom Routines (5-15 min) */}
      {activeTab === 'routines' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-6 py-4">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>Micro-activitats de 5 a 15 minuts per començar la sessió</span>
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                Rutines d’aula per entrenar la mirada matemàtica
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Exemples per a:</span>
              <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                {PRIMARY_CYCLES.map((cycle) => (
                  <button
                    key={cycle.id}
                    type="button"
                    onClick={() => setRoutineCycle(cycle.id)}
                    className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      routineCycle === cycle.id
                        ? 'bg-white text-teal-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cycle.shortName}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {CLASSROOM_ROUTINES.map((routine) => (
              <article
                key={routine.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 space-y-4"
              >
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-teal-800">{routine.origin}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{routine.duration}</span>
                      <span aria-hidden="true">·</span>
                      <span>{routine.cycles.join(' · ')}</span>
                    </div>
                    <h4 className="font-display text-lg font-bold text-slate-900">
                      {routine.name}
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-600">{routine.purpose}</p>
                  </div>

                  <div className="space-y-1.5 border-t border-slate-100 pt-3">
                    <div className="text-xs font-semibold text-slate-900">Com aplicar-la pas a pas</div>
                    <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-slate-700">
                      {routine.steps.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-slate-100 pt-3">
                  <div className="rounded-xl bg-teal-50/60 px-3.5 py-2.5 text-xs leading-relaxed text-slate-800">
                    <span className="font-semibold text-teal-900">
                      Exemple ({PRIMARY_CYCLES.find((c) => c.id === routineCycle)?.name}):{' '}
                    </span>
                    {routine.exampleByCycle[routineCycle]}
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-600">
                    <span className="font-semibold text-slate-900">Clau docent: </span>
                    {routine.goldenRule}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: CPA Manipulatives Guide */}
      {activeTab === 'cpa' && (
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="max-w-3xl space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
                <Blocks className="h-4 w-4 shrink-0" />
                <span>Enfocament CPA (Jerome Bruner · CESIRE · Singapur)</span>
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                Guia de materials manipulatius: del Concret al Pictòric i a l’Abstracte
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                Manipular no és només per als petits: és la porta d’entrada per construir significat a qualsevol curs de Primària abans de passar al dibuix i al càlcul simbòlic.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setCpaCycleFilter('all')}
                className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  cpaCycleFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tots ({MANIPULATIVE_CPA_GUIDES.length})
              </button>
              {PRIMARY_CYCLES.map((cycle) => (
                <button
                  key={cycle.id}
                  type="button"
                  onClick={() => setCpaCycleFilter(cycle.id)}
                  className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    cpaCycleFilter === cycle.id
                      ? 'bg-white text-teal-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cycle.id}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredCpaGuides.map((guide) => (
              <article key={guide.id} className="py-5 first:pt-1 last:pb-1 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h4 className="font-display text-lg font-bold text-slate-900">
                      {guide.name}
                    </h4>
                    <div className="text-xs text-slate-500">
                      <span className="font-semibold text-teal-800">{guide.cycles.join(' · ')}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{guide.mathConcepts}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-3.5 space-y-1">
                    <div className="text-xs font-bold text-slate-900">1. Concret (Material)</div>
                    <p className="text-xs leading-relaxed text-slate-700">{guide.concreteStage}</p>
                  </div>
                  <div className="rounded-xl bg-teal-50/50 p-3.5 space-y-1">
                    <div className="text-xs font-bold text-teal-950">2. Pictòric (Esquema)</div>
                    <p className="text-xs leading-relaxed text-slate-700">{guide.pictorialStage}</p>
                  </div>
                  <div className="rounded-xl bg-indigo-50/50 p-3.5 space-y-1">
                    <div className="text-xs font-bold text-indigo-950">3. Abstracte (Símbol)</div>
                    <p className="text-xs leading-relaxed text-slate-700">{guide.abstractStage}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 pt-1 text-xs md:grid-cols-2">
                  <div className="text-slate-700">
                    <span className="font-semibold text-teal-900">Pregunta pont: </span>
                    «{guide.bridgeQuestion}»
                  </div>
                  <div className="text-slate-600">
                    <span className="font-semibold text-amber-900">Vigilància didàctica: </span>
                    {guide.commonPitfall}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: Formative Assessment Rubric & Teacher Question Bank */}
      {activeTab === 'assessment' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-4">
            <div className="max-w-3xl space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
                <ClipboardCheck className="h-4 w-4 shrink-0" />
                <span>Avaluació formativa del procés (no només del resultat final)</span>
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                Pauta d’observació competencial en resolució de problemes
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                Alineada amb les competències específiques del Decret 175/2022 per recollir evidències qualitatives mentre els infants pensen, representen i expliquen.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold text-slate-900 w-[22%]">Dimensió</th>
                    <th className="py-2.5 px-3 font-semibold text-amber-900 w-[26%]">Inici · Amb suport</th>
                    <th className="py-2.5 px-3 font-semibold text-slate-800 w-[26%]">En procés · Guiat</th>
                    <th className="py-2.5 pl-3 font-semibold text-teal-900 w-[26%]">Consolidat · Autònom</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {FORMATIVE_RUBRIC_DIMENSIONS.map((row) => (
                    <tr key={row.id} className="align-top">
                      <td className="py-3.5 pr-4">
                        <div className="font-semibold text-slate-900">{row.dimension}</div>
                        <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                          {row.curriculumLink}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 leading-relaxed text-slate-600">{row.starting}</td>
                      <td className="py-3.5 px-3 leading-relaxed text-slate-700">{row.developing}</td>
                      <td className="py-3.5 pl-3 leading-relaxed text-slate-900 font-medium">
                        {row.consolidated}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Banc de preguntes potents per acompanyar sense substituir el pensament
              </h3>
              <p className="text-xs text-slate-600">
                Fes clic a la icona de còpia per enganxar qualsevol pregunta a les instruccions o a la guia d’una fitxa.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {TEACHER_QUESTION_BANK.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-2.5"
                >
                  <div>
                    <h4 className="font-display text-base font-bold text-slate-900">
                      {cat.moment}
                    </h4>
                    <p className="text-[11px] text-slate-500">{cat.intention}</p>
                  </div>
                  <ul className="space-y-1.5">
                    {cat.questions.map((q, idx) => {
                      const copyKey = `q-${cat.id}-${idx}`;
                      const isCopied = copiedId === copyKey;
                      return (
                        <li
                          key={idx}
                          className="flex items-start justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs leading-relaxed text-slate-800 border border-slate-100"
                        >
                          <span>«{q}»</span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(copyKey, q)}
                            title="Copiar pregunta"
                            className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-50 hover:text-teal-800"
                          >
                            {isCopied ? (
                              <Check className="h-3.5 w-3.5 text-teal-700" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: 60-Minute Rich Problem-Solving Session Blueprint */}
      {activeTab === 'session' && (
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-6">
          <div className="max-w-3xl space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
              <Clock className="h-4 w-4 shrink-0" />
              <span>Model de sessió en 4 temps (60 minuts)</span>
            </div>
            <h3 className="font-display text-xl font-bold text-slate-900">
              Com organitzar una sessió rica de resolució de problemes a Primària
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Inspirat en el model de classe en tres parts (Van de Walle), Building Thinking Classrooms (Liljedahl) i les orientacions del CESIRE.
            </p>
          </div>

          {/* Visual proportional time bar */}
          <div className="space-y-2">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="bg-teal-600" style={{width: '17%'}} title="Llançament · 10 min" />
              <div className="bg-teal-800" style={{width: '42%'}} title="Exploració · 25 min" />
              <div className="bg-indigo-600" style={{width: '25%'}} title="Conversa · 15 min" />
              <div className="bg-slate-700" style={{width: '16%'}} title="Tancament · 10 min" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-600 tabular-nums">
              <span>1. Llançament · 10’</span>
              <span>2. Exploració activa · 25’</span>
              <span>3. Conversa matemàtica · 15’</span>
              <span>4. Tancament · 10’</span>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {RICH_SESSION_TIMELINE.map((phase) => (
              <article
                key={phase.step}
                className="grid grid-cols-1 gap-4 py-5 first:pt-2 last:pb-1 lg:grid-cols-12"
              >
                <div className="lg:col-span-4 space-y-1">
                  <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-slate-500">
                    <span className="font-bold text-teal-800">Fase 0{phase.step}</span>
                    <span aria-hidden="true">·</span>
                    <span>{phase.minutes}</span>
                  </div>
                  <h4 className="font-display text-lg font-bold text-slate-900">
                    {phase.name}
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-600">{phase.focus}</p>
                  <div className="pt-1.5 text-[11px] font-medium text-indigo-800">
                    A l’app: {phase.appToolTip}
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-900">Paper del docent</div>
                  <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-700">
                    {phase.teacherRole.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-4 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-900">Paper de l’alumnat</div>
                  <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-700">
                    {phase.studentRole.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
