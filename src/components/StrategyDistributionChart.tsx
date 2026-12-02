import React, {useMemo, useState} from 'react';
import {max, scaleBand, scaleLinear} from 'd3';
import {BarChart3} from 'lucide-react';
import {STRATEGIES} from '../data/gimcamaticaData';
import type {Challenge, SavedDossier, StrategyId} from '../types/gimcamatica';

interface StrategyDistributionChartProps {
  dossiers: SavedDossier[];
  challenges: Challenge[];
  onFilterByStrategy?: (strategyId: StrategyId) => void;
}

interface StrategyStat {
  id: StrategyId;
  code: string;
  name: string;
  count: number;
  dossierCount: number;
}

export const StrategyDistributionChart: React.FC<StrategyDistributionChartProps> = ({
  dossiers,
  challenges,
  onFilterByStrategy,
}) => {
  const [hoveredId, setHoveredId] = useState<StrategyId | null>(null);
  const [selectedDossierFilter, setSelectedDossierFilter] = useState<string | 'all'>('all');

  const {stats, totalUses, minCount, leastUsed} = useMemo(() => {
    const challengeById = new Map(challenges.map((c) => [c.id, c]));
    const counts = new Map<StrategyId, number>();
    const dossierSets = new Map<StrategyId, Set<string>>();

    for (const s of STRATEGIES) {
      counts.set(s.id, 0);
      dossierSets.set(s.id, new Set());
    }

    let total = 0;
    const targetDossiers =
      selectedDossierFilter === 'all'
        ? dossiers
        : dossiers.filter((d) => d.id === selectedDossierFilter);

    for (const dossier of targetDossiers) {
      for (const chId of dossier.challengeIds) {
        const ch = challengeById.get(chId);
        if (!ch) continue;
        counts.set(ch.strategyId, (counts.get(ch.strategyId) ?? 0) + 1);
        dossierSets.get(ch.strategyId)?.add(dossier.id);
        total += 1;
      }
    }

    const list: StrategyStat[] = STRATEGIES.map((s) => ({
      id: s.id,
      code: String(s.id).padStart(2, '0'),
      name: s.name,
      count: counts.get(s.id) ?? 0,
      dossierCount: dossierSets.get(s.id)?.size ?? 0,
    }));

    const minVal = list.reduce((acc, item) => Math.min(acc, item.count), Infinity);
    const underused = list.filter((item) => item.count === minVal);

    return {
      stats: list,
      totalUses: total,
      minCount: Number.isFinite(minVal) ? minVal : 0,
      leastUsed: underused,
    };
  }, [dossiers, challenges, selectedDossierFilter]);

  // D3 layout dimensions & scales
  const width = 640;
  const height = 164;
  const margin = {top: 18, right: 14, bottom: 28, left: 30};
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;

  const xScale = useMemo(
    () =>
      scaleBand<string>()
        .domain(stats.map((s) => s.code))
        .range([0, innerW])
        .padding(0.28),
    [stats, innerW],
  );

  const maxCount = max(stats, (d) => d.count) ?? 0;
  const yDomainMax = Math.max(4, maxCount);

  const yScale = useMemo(
    () => scaleLinear().domain([0, yDomainMax]).nice().range([innerH, 0]),
    [yDomainMax, innerH],
  );

  const yTicks = useMemo(
    () => yScale.ticks(4).filter((t) => Number.isInteger(t)),
    [yScale],
  );

  const hoveredStat = stats.find((s) => s.id === hoveredId) ?? null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-teal-700 shrink-0" />
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Distribució de les 12 estratègies als dossiers guardats
            </h3>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {dossiers.length === 0
                ? 'Cap dossier desat encara · 0 aparicions totals'
                : selectedDossierFilter === 'all'
                  ? `${dossiers.length} ${dossiers.length === 1 ? 'dossier' : 'dossiers'} · ${totalUses} ${totalUses === 1 ? 'repte assignat' : 'reptes assignats'}`
                  : `Dossier seleccionat · ${totalUses} ${totalUses === 1 ? 'repte assignat' : 'reptes assignats'}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Dossier Selector for Charts */}
          {dossiers.length > 0 && (
            <label className="text-xs font-semibold text-slate-700">
              Dossier:
              <select
                value={selectedDossierFilter}
                onChange={(e) => setSelectedDossierFilter(e.target.value)}
                className="ml-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-normal text-slate-800 focus:border-teal-600 focus:outline-none"
              >
                <option value="all">Tots els dossiers (Global)</option>
                {dossiers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.challengeIds.length} reptes)
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="text-[11px] text-slate-600 hidden sm:block">
            {hoveredStat ? (
              <span className="font-medium text-slate-900 tabular-nums">
                {hoveredStat.code}. {hoveredStat.name}:{' '}
                <strong className="font-mono">{hoveredStat.count}</strong>{' '}
                {hoveredStat.count === 1 ? 'ús' : 'usos'} ({hoveredStat.dossierCount}{' '}
                {hoveredStat.dossierCount === 1 ? 'dossier' : 'dossiers'})
              </span>
            ) : (
              <span className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs bg-teal-600" />
                  <span>Ús habitual</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs border border-orange-500 bg-orange-200" />
                  <span>Menys utilitzades</span>
                </span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label="Gràfic de barres amb la freqüència de les 12 estratègies als dossiers desats"
        >
          <g transform={`translate(${margin.left},${margin.top})`}>
            {/* Horizontal grid lines */}
            {yTicks.map((tick) => {
              const y = yScale(tick);
              return (
                <g key={tick} transform={`translate(0,${y})`}>
                  <line
                    x1={0}
                    x2={innerW}
                    y1={0}
                    y2={0}
                    stroke={tick === 0 ? '#CBD5E1' : '#F1F5F9'}
                    strokeWidth={tick === 0 ? 1.2 : 1}
                  />
                  <text
                    x={-8}
                    y={3.5}
                    textAnchor="end"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#64748B"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Strategy Bars */}
            {stats.map((item) => {
              const barX = xScale(item.code) ?? 0;
              const barW = xScale.bandwidth();
              const isUnderused = totalUses > 0 ? item.count === minCount : item.count === 0;
              const isZero = item.count === 0;
              const barY = isZero ? innerH - 4 : yScale(item.count);
              const barH = isZero ? 4 : Math.max(2, innerH - barY);
              const isHovered = hoveredId === item.id;

              const fill = isZero
                ? '#FFEDD5'
                : isUnderused
                  ? isHovered
                    ? '#C2410C'
                    : '#EA580C'
                  : isHovered
                    ? '#0F766E'
                    : '#0D9488';

              const stroke = isZero ? '#EA580C' : 'none';

              return (
                <g
                  key={item.id}
                  className={onFilterByStrategy ? 'cursor-pointer' : undefined}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onFilterByStrategy?.(item.id)}
                >
                  <title>
                    {`${item.code}. ${item.name}: ${item.count} ${item.count === 1 ? 'repte' : 'reptes'} en ${item.dossierCount} ${item.dossierCount === 1 ? 'dossier' : 'dossiers'}`}
                  </title>
                  {/* Transparent full-column hit target for easy hover/click */}
                  <rect
                    x={barX - 3}
                    y={0}
                    width={barW + 6}
                    height={innerH + 22}
                    fill="transparent"
                  />
                  <rect
                    x={barX}
                    y={barY}
                    width={barW}
                    height={barH}
                    rx={3}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isZero ? 1.2 : 0}
                    strokeDasharray={isZero ? '3 2' : undefined}
                  />
                  <text
                    x={barX + barW / 2}
                    y={barY - 5}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="600"
                    fill={isUnderused ? '#C2410C' : '#334155'}
                  >
                    {item.count}
                  </text>
                  <text
                    x={barX + barW / 2}
                    y={innerH + 16}
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={isHovered || isUnderused ? '700' : '500'}
                    fill={isHovered ? '#0F172A' : isUnderused ? '#C2410C' : '#475569'}
                  >
                    {item.code}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Concise underused strategy summary with 1-click filter */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
        <div className="text-slate-600">
          {totalUses === 0 ? (
            <span>
              Desa un dossier amb els teus reptes seleccionats per detectar quines estratègies queden poc treballades.
            </span>
          ) : (
            <span>
              <span className="font-semibold text-orange-800">
                Menys utilitzades ({minCount} {minCount === 1 ? 'ús' : 'usos'}):
              </span>{' '}
              {leastUsed.map((s, idx) => (
                <React.Fragment key={s.id}>
                  {idx > 0 && <span className="text-slate-400"> · </span>}
                  {onFilterByStrategy ? (
                    <button
                      type="button"
                      onClick={() => onFilterByStrategy(s.id)}
                      className="font-medium text-slate-800 underline decoration-orange-300 underline-offset-2 hover:text-teal-700"
                    >
                      {s.code}. {s.name}
                    </button>
                  ) : (
                    <span className="font-medium text-slate-800">
                      {s.code}. {s.name}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </span>
          )}
        </div>
        {onFilterByStrategy && totalUses > 0 && (
          <span className="text-[11px] text-slate-400">
            Clica una barra per cercar reptes d’aquesta estratègia
          </span>
        )}
      </div>
    </section>
  );
};
