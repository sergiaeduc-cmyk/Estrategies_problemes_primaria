import React, {useMemo, useState} from 'react';
import {BarChart3, CheckCircle2, FolderOpen, Layers, SlidersHorizontal, TrendingUp} from 'lucide-react';
import {STRATEGIES} from '../data/gimcamaticaData';
import type {Challenge, SavedDossier} from '../types/gimcamatica';

interface DossierAnalyticsDashboardProps {
  dossiers: SavedDossier[];
  challenges: Challenge[];
  onSelectDossier?: (dossierId: string) => void;
}

export const DossierAnalyticsDashboard: React.FC<DossierAnalyticsDashboardProps> = ({
  dossiers,
  challenges,
  onSelectDossier,
}) => {
  const [viewMode, setViewMode] = useState<'comparative' | 'specific'>('comparative');
  const [selectedDossierId, setSelectedDossierId] = useState<string>(
    dossiers[0]?.id ?? '',
  );

  const challengeById = useMemo(
    () => new Map(challenges.map((c) => [c.id, c])),
    [challenges],
  );

  const dossierMetrics = useMemo(() => {
    return dossiers.map((d) => {
      const dChallenges = d.challengeIds
        .map((id) => challengeById.get(id))
        .filter((c): c is Challenge => Boolean(c));
      const total = dChallenges.length;
      const diffCounts = [0, 0, 0, 0, 0, 0];
      const strategies = new Set<number>();
      let diffSum = 0;

      for (const c of dChallenges) {
        const diff = c.difficulty ?? 3;
        diffCounts[diff] = (diffCounts[diff] || 0) + 1;
        strategies.add(c.strategyId);
        diffSum += diff;
      }

      const avgDiff = total > 0 ? (diffSum / total).toFixed(1) : '—';

      return {
        id: d.id,
        name: d.name,
        description: d.description,
        total,
        diffCounts,
        strategiesCount: strategies.size,
        avgDiff,
        challenges: dChallenges,
      };
    });
  }, [dossiers, challengeById]);

  const activeDossierMetric =
    dossierMetrics.find((m) => m.id === selectedDossierId) ?? dossierMetrics[0];

  if (dossiers.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <BarChart3 className="h-5 w-5" />
        </div>
        <h3 className="font-display text-base font-bold text-slate-900">
          Sense dades per al Dashboard de Dossiers
        </h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Creeu i deseu almenys un dossier de reptes per visualitzar les analítiques comparatives i mètriques de dificultat.
        </p>
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
      {/* Dashboard Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Dashboard Analític de Dossiers
            </h3>
            <p className="text-xs text-slate-500">
              Comparativa de progrés, distribució de dificultats (1–5) i varietat d'estratègies
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode('comparative')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'comparative'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Vista Comparativa Global
          </button>
          <button
            type="button"
            onClick={() => setViewMode('specific')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'specific'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mètriques per Dossier
          </button>
        </div>
      </div>

      {viewMode === 'comparative' ? (
        /* COMPARATIVE DASHBOARD VIEW */
        <div className="space-y-6">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                Total Dossiers
              </div>
              <div className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                {dossiers.length}
              </div>
              <div className="text-[11px] text-slate-600">
                Dossiers actius guardats
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                Reptes Assignats (Total)
              </div>
              <div className="font-mono text-xl font-bold text-teal-800 tabular-nums">
                {dossierMetrics.reduce((acc, m) => acc + m.total, 0)}
              </div>
              <div className="text-[11px] text-slate-600">
                Activitats distribuïdes
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                Mitjana de Dificultat Global
              </div>
              <div className="font-mono text-xl font-bold text-orange-700 tabular-nums">
                {(
                  dossierMetrics.reduce((acc, m) => acc + Number(m.avgDiff === '—' ? 3 : m.avgDiff), 0) /
                  (dossierMetrics.length || 1)
                ).toFixed(1)}{' '}
                / 5.0
              </div>
              <div className="text-[11px] text-slate-600">
                Nivell general de complexitat
              </div>
            </div>
          </div>

          {/* Comparative Difficulty Distribution Table / Bars */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>Distribució Comparativa de Dificultat (Nivells 1 a 5) per Dossier</span>
              <span className="text-[11px] font-normal text-slate-500">
                (N1 = inicial · N5 = avançat)
              </span>
            </div>

            <div className="space-y-3 pt-1">
              {dossierMetrics.map((dm) => (
                <div key={dm.id} className="space-y-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 truncate max-w-[240px]">
                      {dm.name}
                    </span>
                    <span className="font-mono text-[11px] text-slate-600">
                      {dm.total} reptes · Dif. mitjana: <strong className="text-teal-800">{dm.avgDiff}</strong> · {dm.strategiesCount}/12 estratègies
                    </span>
                  </div>

                  {/* Stacked / Segmented Bar for N1-N5 */}
                  <div className="flex h-5 w-full overflow-hidden rounded-md bg-slate-200">
                    {[
                      {lvl: 1, label: 'N1', color: 'bg-teal-300'},
                      {lvl: 2, label: 'N2', color: 'bg-teal-500'},
                      {lvl: 3, label: 'N3', color: 'bg-sky-500'},
                      {lvl: 4, label: 'N4', color: 'bg-orange-400'},
                      {lvl: 5, label: 'N5', color: 'bg-orange-600'},
                    ].map((item) => {
                      const count = dm.diffCounts[item.lvl] || 0;
                      const pct = dm.total > 0 ? (count / dm.total) * 100 : 0;
                      if (pct === 0) return null;
                      return (
                        <div
                          key={item.lvl}
                          className={`${item.color} h-full transition-all flex items-center justify-center text-[10px] font-mono font-bold text-white`}
                          style={{width: `${pct}%`}}
                          title={`Nivell ${item.lvl}: ${count} reptes (${Math.round(pct)}%)`}
                        >
                          {pct >= 12 ? `${item.lvl} (${count})` : ''}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* SPECIFIC DOSSIER DRILL-DOWN VIEW */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-2">
              <span>Seleccionar dossier a analitzar:</span>
              <select
                value={selectedDossierId}
                onChange={(e) => setSelectedDossierId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-normal text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {dossierMetrics.map((dm) => (
                  <option key={dm.id} value={dm.id}>
                    {dm.name} ({dm.total} reptes)
                  </option>
                ))}
              </select>
            </label>

            {activeDossierMetric && (
              <div className="text-xs text-slate-600">
                Dificultat mitjana: <strong className="font-mono text-teal-800">{activeDossierMetric.avgDiff}/5</strong>
              </div>
            )}
          </div>

          {activeDossierMetric && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left: Metrics summary */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <h4 className="font-display text-sm font-bold text-slate-900">
                  Resum de Mètriques: {activeDossierMetric.name}
                </h4>
                {activeDossierMetric.description && (
                  <p className="text-xs text-slate-600">{activeDossierMetric.description}</p>
                )}

                <div className="space-y-2 pt-2 text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">Total activitats / reptes:</span>
                    <span className="font-mono font-bold text-slate-900">{activeDossierMetric.total}</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">Varietat d'estratègies heurístiques:</span>
                    <span className="font-mono font-bold text-teal-700">{activeDossierMetric.strategiesCount} / 12</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">Dificultat mitjana:</span>
                    <span className="font-mono font-bold text-orange-700">{activeDossierMetric.avgDiff} / 5</span>
                  </div>
                </div>

                {onSelectDossier && (
                  <button
                    type="button"
                    onClick={() => onSelectDossier(activeDossierMetric.id)}
                    className="mt-2 w-full flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    <span>Obrir i gestionar aquest dossier</span>
                  </button>
                )}
              </div>

              {/* Right: Difficulty breakdown bar chart */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <h4 className="font-display text-sm font-bold text-slate-900">
                  Desglossament per Nivells de Dificultat (1–5)
                </h4>
                <div className="space-y-2 pt-2">
                  {[1, 2, 3, 4, 5].map((lvl) => {
                    const count = activeDossierMetric.diffCounts[lvl] || 0;
                    const pct = activeDossierMetric.total > 0 ? Math.round((count / activeDossierMetric.total) * 100) : 0;
                    return (
                      <div key={lvl} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700">Nivell {lvl}</span>
                          <span className="font-mono text-slate-600">
                            {count} {count === 1 ? 'repte' : 'reptes'} ({pct}%)
                          </span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-md bg-slate-100">
                          <div
                            className="h-full bg-teal-600 transition-all rounded-md"
                            style={{width: `${pct}%`}}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
