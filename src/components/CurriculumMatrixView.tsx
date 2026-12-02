import React, {useState} from 'react';
import {Plus, Sparkles} from 'lucide-react';
import {
  getCycleForLevel,
  MATH_TOPICS,
  PRIMARY_CYCLES,
  STRATEGIES,
} from '../data/gimcamaticaData';
import type {
  Challenge,
  GradeLevel,
  MathTopicId,
  PrimaryCycle,
  StrategyId,
} from '../types/gimcamatica';

interface CurriculumMatrixViewProps {
  challenges: Challenge[];
  onCreateFromPair: (strategyId: StrategyId, topicId: MathTopicId, level: GradeLevel) => void;
  onOpenChallenge: (challenge: Challenge) => void;
}

const CYCLE_DEFAULT_LEVEL: Record<PrimaryCycle, GradeLevel> = {
  CI: '2n Primària',
  CM: '4t Primària',
  CS: '6è Primària',
};

export const CurriculumMatrixView: React.FC<CurriculumMatrixViewProps> = ({
  challenges,
  onCreateFromPair,
  onOpenChallenge,
}) => {
  const [selectedCycle, setSelectedCycle] = useState<PrimaryCycle | 'all'>('all');
  const [selectedTopicId, setSelectedTopicId] = useState<MathTopicId | 'all'>('all');

  const cycleTopics =
    selectedCycle === 'all'
      ? MATH_TOPICS
      : MATH_TOPICS.filter((t) => t.cycles.includes(selectedCycle));

  const visibleTopics =
    selectedTopicId === 'all'
      ? cycleTopics
      : cycleTopics.filter((t) => t.id === selectedTopicId);

  const cycleChallenges =
    selectedCycle === 'all'
      ? challenges
      : challenges.filter((c) => getCycleForLevel(c.level) === selectedCycle);

  const resolveLevelForTopic = (defaultLevel: GradeLevel): GradeLevel => {
    if (selectedCycle === 'all') return defaultLevel;
    return CYCLE_DEFAULT_LEVEL[selectedCycle];
  };

  return (
    <div className="space-y-6">
      {/* Full Matrix Table with Cycle Filter & Color Gradation */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
              Mapa Curricular de Primària (Continguts × 12 Estratègies)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Filtra per cicle per veure els blocs curriculars i les estratègies prioritàries de cada etapa. Clica qualsevol cel·la per obrir reptes o crear-ne un de nou.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-700 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs">
              <span className="font-bold text-slate-900">Intensitat:</span>
              <span className="inline-flex items-center gap-1.5" title="Sense activitats (0)">
                <span className="inline-block h-3.5 w-3.5 rounded border border-slate-300 bg-white" />
                <span>Cap (0)</span>
              </span>
              <span className="inline-flex items-center gap-1.5" title="Baixa densitat (1 activitat)">
                <span className="inline-block h-3.5 w-3.5 rounded bg-teal-200 border border-teal-300" />
                <span>1</span>
              </span>
              <span className="inline-flex items-center gap-1.5" title="Densitat mitjana (2-3 activitats)">
                <span className="inline-block h-3.5 w-3.5 rounded bg-teal-600" />
                <span>2–3</span>
              </span>
              <span className="inline-flex items-center gap-1.5" title="Alta densitat (4+ activitats)">
                <span className="inline-block h-3.5 w-3.5 rounded bg-teal-950" />
                <span>4+</span>
              </span>
            </div>

            <select
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value as MathTopicId | 'all')}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              <option value="all">Tots els blocs ({cycleTopics.length})</option>
              {cycleTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cycle Selector Bar */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          <span className="mr-1 text-xs font-semibold text-slate-600">Cicle:</span>
          <button
            type="button"
            onClick={() => {
              setSelectedCycle('all');
              setSelectedTopicId('all');
            }}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedCycle === 'all'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Tota Primària (1r–6è)
          </button>
          {PRIMARY_CYCLES.map((cycle) => (
            <button
              key={cycle.id}
              type="button"
              onClick={() => {
                setSelectedCycle(cycle.id);
                setSelectedTopicId('all');
              }}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedCycle === cycle.id
                  ? 'bg-teal-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cycle.name}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="py-2.5 pr-4 font-semibold">Bloc de contingut</th>
                {STRATEGIES.map((s) => {
                  const isPriorityCol =
                    selectedCycle !== 'all' && s.cyclePriority[selectedCycle] === 'prioritaria';
                  return (
                    <th
                      key={s.id}
                      className={`min-w-[78px] px-1.5 py-2.5 text-center font-medium ${
                        isPriorityCol ? 'bg-teal-50/70' : ''
                      }`}
                      title={`${s.name}: ${s.tagline}`}
                    >
                      <div className="font-mono text-[11px] text-slate-400">
                        {String(s.id).padStart(2, '0')}
                        {isPriorityCol ? ' ★' : ''}
                      </div>
                      <div
                        className={`truncate text-[11px] font-semibold ${
                          isPriorityCol ? 'text-teal-900' : 'text-slate-800'
                        }`}
                      >
                        {s.name}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleTopics.map((topic) => (
                <tr key={topic.id} className="hover:bg-slate-50/60">
                  <td className="py-2.5 pr-4">
                    <div className="font-semibold text-slate-900">{topic.shortName}</div>
                    <div className="text-[11px] text-slate-500">
                      {topic.cycles.join(' · ')}
                    </div>
                  </td>
                  {STRATEGIES.map((s) => {
                    const matches = cycleChallenges.filter(
                      (c) => c.topicId === topic.id && c.strategyId === s.id,
                    );
                    const isRecommended = topic.suggestedStrategies.includes(s.id);
                    const isPriorityCol =
                      selectedCycle !== 'all' && s.cyclePriority[selectedCycle] === 'prioritaria';
                    const count = matches.length;

                    let cellClass =
                      'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-700';
                    if (count === 1) {
                      cellClass =
                        'border-teal-300 bg-teal-100 text-teal-900 font-semibold hover:bg-teal-200';
                    } else if (count >= 2 && count <= 3) {
                      cellClass =
                        'border-teal-600 bg-teal-600 text-white font-bold hover:bg-teal-700 shadow-2xs';
                    } else if (count >= 4) {
                      cellClass =
                        'border-teal-900 bg-teal-950 text-white font-bold hover:bg-teal-900 shadow-xs';
                    } else if (isRecommended) {
                      cellClass =
                        'border-teal-300 bg-teal-50/80 text-teal-700 hover:bg-teal-100';
                    }

                    return (
                      <td
                        key={s.id}
                        className={`p-1 text-center ${isPriorityCol ? 'bg-teal-50/35' : ''}`}
                      >
                        {count > 0 ? (
                          <button
                            type="button"
                            onClick={() => onOpenChallenge(matches[0])}
                            title={`${count} reptes creats. Obrir «${matches[0].title}»`}
                            className={`inline-flex h-8 w-full items-center justify-center rounded-md border font-mono text-xs tabular-nums transition-colors ${cellClass}`}
                          >
                            {count}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onCreateFromPair(
                                s.id,
                                topic.id,
                                resolveLevelForTopic(topic.defaultLevel),
                              )
                            }
                            title={`Crear repte de ${topic.shortName} amb ${s.name}`}
                            className={`inline-flex h-8 w-full items-center justify-center rounded-md border text-xs transition-colors ${cellClass}`}
                          >
                            {isRecommended ? (
                              <Sparkles className="h-3.5 w-3.5" />
                            ) : (
                              <Plus className="h-3 w-3" />
                            )}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Topic cards summary placed below */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900">
            Resum per Blocs Matemàtics d’Educació Primària (Decret 175/2022)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Continguts curriculars distribuïts per cicles (CI, CM i CS) i estratègies recomanades per a cada bloc.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {visibleTopics.map((topic) => {
            const topicChallenges = cycleChallenges.filter((c) => c.topicId === topic.id);
            return (
              <div
                key={topic.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {topic.name}
                    </h3>
                    <span className="shrink-0 font-mono text-xs font-semibold text-teal-800 tabular-nums">
                      {topicChallenges.length} reptes
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    Cicles: {topic.cycles.join(' · ')} · Curs base: {topic.defaultLevel}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {topic.description}
                  </p>
                  <div className="mt-2.5 text-[11px] text-slate-500">
                    Paraules clau: {topic.curriculumKeywords.join(' · ')}
                  </div>
                </div>

                <div className="mt-3 border-t border-slate-200 pt-2.5">
                  <div className="mb-1.5 text-[11px] font-semibold text-slate-700">
                    Estratègies recomanades:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {topic.suggestedStrategies.map((sid) => {
                      const s = STRATEGIES.find((st) => st.id === sid);
                      if (!s) return null;
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() =>
                            onCreateFromPair(
                              sid,
                              topic.id,
                              resolveLevelForTopic(topic.defaultLevel),
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-white px-2 py-1 text-[11px] font-medium text-teal-800 hover:bg-teal-50"
                        >
                          <Plus className="h-3 w-3" />
                          <span>{s.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
