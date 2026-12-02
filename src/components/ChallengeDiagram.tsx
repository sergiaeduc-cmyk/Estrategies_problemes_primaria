import React from 'react';
import type {DiagramConfig} from '../types/gimcamatica';

interface ChallengeDiagramProps {
  diagram: DiagramConfig;
  compact?: boolean;
}

function wrapSvgLines(text: string, maxChars: number, maxLines = 3): string[] {
  const clean = (text || '').trim();
  if (!clean) return [''];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      if (word.length <= maxChars) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += maxChars) {
          lines.push(word.slice(i, i + maxChars));
        }
        current = lines.pop() ?? '';
      }
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      if (word.length <= maxChars) {
        current = word;
      } else {
        current = '';
        for (let i = 0; i < word.length; i += maxChars) {
          lines.push(word.slice(i, i + maxChars));
        }
        current = lines.pop() ?? '';
      }
    }
  }
  if (current) lines.push(current);

  if (lines.length <= maxLines) return lines;
  const trimmed = lines.slice(0, maxLines);
  const last = trimmed[maxLines - 1];
  trimmed[maxLines - 1] =
    last.length >= maxChars ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
  return trimmed;
}

export const ChallengeDiagram: React.FC<ChallengeDiagramProps> = ({diagram, compact = false}) => {
  if (diagram.type === 'none') {
    return null;
  }

  if (diagram.type === 'image') {
    if (!diagram.src) return null;
    return (
      <figure
        className={`rounded-xl border border-slate-200 bg-slate-50/60 text-center print-avoid-break ${
          compact ? 'p-2' : 'p-3'
        }`}
      >
        <img
          src={diagram.src}
          alt={diagram.caption || 'Il·lustració del repte'}
          referrerPolicy="no-referrer"
          className={`mx-auto rounded-lg object-contain ${compact ? 'max-h-28' : 'max-h-48'} w-auto max-w-full`}
        />
        {diagram.caption && (
          <figcaption className="mt-1.5 text-[11px] text-slate-500 break-words leading-relaxed">
            {diagram.caption}
          </figcaption>
        )}
      </figure>
    );
  }

  if (diagram.type === 'bars') {
    const maxVal = Math.max(1, ...diagram.items.map((i) => i.value));
    const palette = ['#0284C7', '#0D9488', '#EA580C', '#475569'];
    return (
      <div
        className={`rounded-xl border border-slate-200 bg-slate-50/70 print-avoid-break ${
          compact ? 'p-2.5' : 'p-3.5'
        }`}
      >
        <div
          className={`font-semibold tracking-wide text-slate-700 break-words ${
            compact ? 'mb-1.5 text-[11px]' : 'mb-2.5 text-xs'
          }`}
        >
          {diagram.title}
        </div>
        <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
          {diagram.items.map((item, idx) => {
            const pct = Math.max(8, Math.round((item.value / maxVal) * 100));
            return (
              <div
                key={`${item.label}-${idx}`}
                className="grid grid-cols-[minmax(88px,150px)_1fr_auto] items-center gap-2.5 sm:gap-3"
              >
                <span className="text-xs font-medium text-slate-700 break-words leading-tight">
                  {item.label}
                </span>
                <div
                  className={`${
                    compact ? 'h-4' : 'h-5'
                  } min-w-[60px] w-full overflow-hidden rounded-md bg-slate-200/70`}
                >
                  <div
                    className="h-full rounded-md transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: palette[idx % palette.length],
                    }}
                  />
                </div>
                <span className="font-mono text-xs font-semibold text-slate-800 text-right tabular-nums whitespace-nowrap">
                  {item.value} {item.unit}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (diagram.type === 'grid-coords') {
    const gridSize = compact ? 156 : 196;
    const pad = 16;
    const svgSize = gridSize + pad * 2;
    const minCoord = -5;
    const maxCoord = 5;
    const step = gridSize / (maxCoord - minCoord);
    const toPx = (val: number, isY = false) =>
      pad + (isY ? (maxCoord - val) * step : (val - minCoord) * step);

    const ptX = toPx(Math.max(minCoord, Math.min(maxCoord, diagram.startX)));
    const ptY = toPx(Math.max(minCoord, Math.min(maxCoord, diagram.startY)), true);
    const labelNearRight = diagram.startX >= 2;
    const labelNearTop = diagram.startY >= 4;

    return (
      <div className="flex flex-col sm:flex-row items-center justify-center gap-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 print-avoid-break">
        <svg
          width={svgSize}
          height={svgSize}
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className="shrink-0 rounded-lg border border-slate-300 bg-white max-w-full h-auto"
          role="img"
          aria-label="Quadrícula de coordenades"
        >
          {Array.from({length: maxCoord - minCoord + 1}).map((_, i) => {
            const coord = minCoord + i;
            const pos = pad + i * step;
            const isZero = coord === 0;
            return (
              <g key={coord}>
                <line
                  x1={pos}
                  y1={pad}
                  x2={pos}
                  y2={pad + gridSize}
                  stroke={isZero ? '#0F172A' : '#CBD5E1'}
                  strokeWidth={isZero ? 1.75 : 0.75}
                />
                <line
                  x1={pad}
                  y1={pos}
                  x2={pad + gridSize}
                  y2={pos}
                  stroke={isZero ? '#0F172A' : '#CBD5E1'}
                  strokeWidth={isZero ? 1.75 : 0.75}
                />
              </g>
            );
          })}
          <circle cx={ptX} cy={ptY} r={5} fill="#EA580C" />
          <text
            x={labelNearRight ? ptX - 8 : ptX + 8}
            y={labelNearTop ? ptY + 14 : ptY - 6}
            textAnchor={labelNearRight ? 'end' : 'start'}
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
            fill="#0F172A"
            fontWeight="600"
          >
            ({diagram.startX}, {diagram.startY})
          </text>
        </svg>
        <div className="space-y-1.5 text-left font-mono text-xs text-slate-700 tabular-nums min-w-0">
          <div className="font-sans text-xs font-semibold text-slate-900">
            Dades del recorregut
          </div>
          <div>
            INICI: ({diagram.startX}, {diagram.startY})
          </div>
          <div>Horitzontal: {diagram.dx >= 0 ? `+${diagram.dx}` : diagram.dx}</div>
          <div>Vertical: {diagram.dy >= 0 ? `+${diagram.dy}` : diagram.dy}</div>
          {diagram.caption && (
            <div className="pt-1 font-sans text-[11px] text-slate-500 break-words leading-relaxed">
              {diagram.caption}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (diagram.type === 'l-shape') {
    const safeOuterW = Math.max(2, diagram.outerW || 6);
    const safeOuterH = Math.max(2, diagram.outerH || 4);
    const maxW = compact ? 200 : 270;
    const maxH = compact ? 100 : 136;
    const scale = Math.min(compact ? 22 : 28, maxW / safeOuterW, maxH / safeOuterH);
    const w = Math.max(64, Math.round(safeOuterW * scale));
    const h = Math.max(48, Math.round(safeOuterH * scale));
    const cw = Math.min(w - 20, Math.max(22, Math.round((diagram.cutW || 1) * scale)));
    const ch = Math.min(h - 20, Math.max(22, Math.round((diagram.cutH || 1) * scale)));
    const ox = 48;
    const oy = 24;
    const svgW = Math.max(w + ox * 2, 230);
    const svgH = h + 52;
    const rectX = Math.round((svgW - w) / 2);

    return (
      <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50/70 p-4 print-avoid-break">
        <div className="mb-2 text-xs font-semibold tracking-wide text-slate-700 break-words text-center">
          {diagram.label}
        </div>
        <svg
          width={svgW}
          height={svgH}
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-auto max-w-full"
          role="img"
          aria-label={diagram.label}
        >
          {/* Main outer rectangle */}
          <rect
            x={rectX}
            y={oy}
            width={w}
            height={h}
            fill="#CCFBF1"
            stroke="#0D9488"
            strokeWidth={1.75}
          />
          {/* Cut corner */}
          <rect
            x={rectX + w - cw}
            y={oy}
            width={cw}
            height={ch}
            fill="#FFFFFF"
            stroke="#EA580C"
            strokeWidth={1.5}
            strokeDasharray="4 2"
          />
          <text
            x={svgW / 2}
            y={oy + h + 18}
            textAnchor="middle"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="600"
            fill="#0F172A"
          >
            {diagram.outerW} {diagram.unit} × {diagram.outerH} {diagram.unit}
          </text>
          <text
            x={cw >= 38 ? rectX + w - cw / 2 : rectX + w + 6}
            y={cw >= 38 ? oy + ch / 2 + 4 : oy + ch / 2 + 3}
            textAnchor={cw >= 38 ? 'middle' : 'start'}
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="700"
            fill="#EA580C"
          >
            {diagram.cutW}×{diagram.cutH}
          </text>
        </svg>
      </div>
    );
  }

  if (diagram.type === 'score-rules') {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 print-avoid-break">
        <div className="mb-3 text-xs font-semibold tracking-wide text-slate-700 break-words">
          {diagram.title}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {diagram.rules.map((r, i) => (
            <div
              key={`${r.label}-${i}`}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-center"
            >
              <div className="text-xs font-medium text-slate-600 break-words">{r.label}</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums break-words">
                {r.points}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 break-words">{r.summary}</div>
            </div>
          ))}
        </div>
        {diagram.footer && (
          <div className="mt-2.5 text-center font-mono text-xs font-medium text-teal-700 break-words">
            {diagram.footer}
          </div>
        )}
      </div>
    );
  }

  if (diagram.type === 'flow-inverse') {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center print-avoid-break">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <div className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-2.5 font-mono text-sm font-semibold text-teal-900 break-words max-w-full">
            {diagram.startLabel}
          </div>
          <div className="flex flex-col items-center">
            <span className="font-mono text-xs font-bold text-orange-600 break-words">
              {diagram.operationLabel}
            </span>
            <span className="text-slate-400">───────▶</span>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-2.5 font-mono text-sm font-semibold text-white break-words max-w-full">
            {diagram.endLabel}
          </div>
        </div>
        {diagram.caption && (
          <div className="mt-2.5 text-xs text-slate-600 break-words leading-relaxed">
            {diagram.caption}
          </div>
        )}
      </div>
    );
  }

  if (diagram.type === 'color-items') {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center print-avoid-break">
        <div className="mb-3 text-xs font-semibold tracking-wide text-slate-700 break-words">
          {diagram.title}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {diagram.colors.map((c, i) => (
            <div
              key={`${c.name}-${i}`}
              className="flex min-w-[78px] items-center justify-center rounded-lg px-4 py-2.5 text-xs font-bold text-white shadow-xs break-words"
              style={{backgroundColor: c.hex}}
            >
              {c.name}
            </div>
          ))}
        </div>
        {diagram.caption && (
          <div className="mt-2.5 text-xs text-slate-600 break-words leading-relaxed">
            {diagram.caption}
          </div>
        )}
      </div>
    );
  }

  if (diagram.type === 'step-target') {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center print-avoid-break">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="rounded-lg bg-slate-900 px-4 py-2 font-mono text-base font-semibold text-white tabular-nums break-words max-w-full">
            {diagram.bigValue}
          </div>
          <span className="font-mono text-sm font-medium text-slate-700 break-words">
            {diagram.subLabel}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {diagram.options.map((opt, idx) => (
            <span
              key={`${opt}-${idx}`}
              className="rounded-md border border-slate-300 bg-white px-3 py-1 font-mono text-xs font-semibold text-slate-800 break-words"
            >
              {opt}
            </span>
          ))}
        </div>
        {diagram.caption && (
          <div className="mt-2 text-xs text-slate-600 break-words leading-relaxed">
            {diagram.caption}
          </div>
        )}
      </div>
    );
  }

  if (diagram.type === 'led-frames') {
    const cell = compact ? 10 : 12;
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center print-avoid-break">
        <div className="flex flex-wrap items-end justify-center gap-6">
          {diagram.frames.map((n, idx) => (
            <div key={`${n}-${idx}`} className="flex flex-col items-center gap-1.5">
              <div
                className="grid gap-0.5"
                style={{
                  gridTemplateColumns: `repeat(${n}, ${cell}px)`,
                }}
              >
                {Array.from({length: n * n}).map((_, cellIdx) => {
                  const row = Math.floor(cellIdx / n);
                  const col = cellIdx % n;
                  const isBorder = row === 0 || row === n - 1 || col === 0 || col === n - 1;
                  return (
                    <div
                      key={cellIdx}
                      style={{width: cell, height: cell}}
                      className={
                        isBorder ? 'rounded-[2px] bg-teal-600' : 'rounded-[2px] bg-transparent'
                      }
                    />
                  );
                })}
              </div>
              <span className="font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                Fase {n} ({n}×{n})
              </span>
            </div>
          ))}
        </div>
        {diagram.caption && (
          <div className="mt-2.5 text-xs text-slate-600 break-words leading-relaxed">
            {diagram.caption}
          </div>
        )}
      </div>
    );
  }

  if (diagram.type === 'number-line') {
    const min = Number.isFinite(diagram.min) ? diagram.min : 0;
    const max = Number.isFinite(diagram.max) && diagram.max > min ? diagram.max : min + 10;
    const span = max - min;
    const rawStep = Number.isFinite(diagram.step) && diagram.step > 0 ? diagram.step : span / 5;
    const tickCount = Math.min(21, Math.max(2, Math.floor(span / rawStep) + 1));
    const step = span / (tickCount - 1);
    const labelStride = tickCount > 12 ? 2 : 1;

    const svgW = compact ? 420 : 480;
    const svgH = 92;
    const padX = 56;
    const lineY = 50;
    const usableW = svgW - padX * 2;
    const toX = (val: number) => padX + ((val - min) / span) * usableW;

    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center print-avoid-break">
        <div className="mb-2 text-xs font-semibold tracking-wide text-slate-700 break-words">
          {diagram.title}
        </div>
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="mx-auto h-auto w-full max-w-[480px]"
          role="img"
          aria-label={diagram.title || 'Recta numèrica'}
        >
          <line
            x1={padX - 10}
            y1={lineY}
            x2={svgW - padX + 10}
            y2={lineY}
            stroke="#0F172A"
            strokeWidth={2}
          />
          <polygon
            points={`${svgW - padX + 14},${lineY} ${svgW - padX + 7},${lineY - 4} ${
              svgW - padX + 7
            },${lineY + 4}`}
            fill="#0F172A"
          />

          {Array.from({length: tickCount}).map((_, i) => {
            const val = Number((min + i * step).toFixed(2));
            const x = toX(val);
            const isZero = val === 0;
            const showTickLabel = i === 0 || i === tickCount - 1 || i % labelStride === 0;
            return (
              <g key={i}>
                <line
                  x1={x}
                  y1={lineY - (isZero ? 8 : 5)}
                  x2={x}
                  y2={lineY + (isZero ? 8 : 5)}
                  stroke={isZero ? '#0D9488' : '#334155'}
                  strokeWidth={isZero ? 2 : 1.25}
                />
                {showTickLabel && (
                  <text
                    x={x}
                    y={lineY + 21}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fill={isZero ? '#0F766E' : '#475569'}
                    fontWeight={isZero ? '700' : '500'}
                  >
                    {val}
                  </text>
                )}
              </g>
            );
          })}

          {diagram.markers.map((m, idx) => {
            const clamped = Math.max(min, Math.min(max, m.value));
            const x = toX(clamped);
            const ratio = (clamped - min) / span;
            const anchor = ratio <= 0.14 ? 'start' : ratio >= 0.86 ? 'end' : 'middle';
            const labelY = idx % 2 === 1 ? lineY - 25 : lineY - 12;
            return (
              <g key={`${m.label}-${idx}`}>
                <circle
                  cx={x}
                  cy={lineY}
                  r={5}
                  fill="#EA580C"
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                />
                <text
                  x={x}
                  y={labelY}
                  textAnchor={anchor}
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="700"
                  fill="#C2410C"
                >
                  {m.label}
                </text>
              </g>
            );
          })}
        </svg>
        {diagram.caption && (
          <div className="mt-1.5 text-xs text-slate-600 break-words leading-relaxed">
            {diagram.caption}
          </div>
        )}
      </div>
    );
  }

  if (diagram.type === 'double-entry-table') {
    const colCount = Math.max(1, diagram.colHeaders.length);
    return (
      <div
        className={`rounded-xl border border-slate-200 bg-slate-50/70 print-avoid-break ${
          compact ? 'p-2.5' : 'p-3.5'
        }`}
      >
        {diagram.title && (
          <div
            className={`font-semibold tracking-wide text-slate-700 break-words ${
              compact ? 'mb-1.5 text-[11px]' : 'mb-2 text-xs'
            }`}
          >
            {diagram.title}
          </div>
        )}
        <div className="w-full">
          <table className="w-full table-auto border-collapse overflow-hidden rounded-lg border border-slate-300 bg-white text-left">
            <thead>
              <tr className="bg-slate-100 text-slate-800">
                <th
                  className={`border border-slate-300 font-semibold text-teal-900 bg-teal-50/80 break-words ${
                    compact ? 'px-2 py-1 text-[10.5px]' : 'px-2.5 py-1.5 text-[11px]'
                  }`}
                >
                  {diagram.cornerLabel || 'Concepte'}
                </th>
                {diagram.colHeaders.map((col, cIdx) => (
                  <th
                    key={`col-${cIdx}`}
                    className={`border border-slate-300 font-semibold text-center break-words ${
                      compact ? 'px-2 py-1 text-[10.5px]' : 'px-2.5 py-1.5 text-[11px]'
                    }`}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {diagram.rowHeaders.map((rowLabel, rIdx) => {
                const rowCells = diagram.cells[rIdx] || [];
                return (
                  <tr key={`row-${rIdx}`}>
                    <th
                      scope="row"
                      className={`border border-slate-300 bg-slate-50 font-semibold text-slate-800 break-words ${
                        compact ? 'px-2 py-1 text-[10.5px]' : 'px-2.5 py-1.5 text-[11px]'
                      }`}
                    >
                      {rowLabel}
                    </th>
                    {Array.from({length: colCount}).map((_, cIdx) => {
                      const val = rowCells[cIdx] ?? '';
                      const isUnknown = val.includes('?');
                      return (
                        <td
                          key={`cell-${rIdx}-${cIdx}`}
                          className={`border border-slate-300 text-center font-mono tabular-nums break-words ${
                            compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
                          } ${
                            isUnknown
                              ? 'bg-orange-50/70 font-bold text-orange-700'
                              : 'text-slate-900 font-medium'
                          }`}
                        >
                          {val || '—'}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {diagram.caption && (
          <div className="mt-1.5 text-[11px] text-slate-600 break-words leading-relaxed">
            {diagram.caption}
          </div>
        )}
      </div>
    );
  }

  if (diagram.type === 'polya-scheme') {
    const stages = [
      {
        step: '1. Comprendre',
        subtitle: 'Dades i incògnita',
        text: diagram.understand,
        tone: 'text-teal-800 bg-teal-50/60 border-teal-200',
      },
      {
        step: '2. Planificar',
        subtitle: 'Estratègia i pla',
        text: diagram.plan,
        tone: 'text-sky-800 bg-sky-50/60 border-sky-200',
      },
      {
        step: '3. Executar',
        subtitle: 'Desenvolupament',
        text: diagram.execute,
        tone: 'text-slate-900 bg-white border-slate-200',
      },
      {
        step: '4. Comprovar',
        subtitle: 'Validació i sentit',
        text: diagram.verify,
        tone: 'text-orange-800 bg-orange-50/60 border-orange-200',
      },
    ];
    return (
      <div
        className={`rounded-xl border border-slate-200 bg-slate-50/70 print-avoid-break ${
          compact ? 'p-2.5' : 'p-3.5'
        }`}
      >
        {diagram.title && (
          <div
            className={`font-semibold tracking-wide text-slate-700 break-words ${
              compact ? 'mb-1.5 text-[11px]' : 'mb-2 text-xs'
            }`}
          >
            {diagram.title}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {stages.map((st) => (
            <div
              key={st.step}
              className={`rounded-lg border ${st.tone} ${compact ? 'px-2.5 py-1.5' : 'px-3 py-2'}`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-bold">{st.step}</span>
                <span className="text-[10px] text-slate-500">{st.subtitle}</span>
              </div>
              <p
                className={`mt-0.5 leading-snug text-slate-800 break-words ${
                  compact ? 'text-[10.5px]' : 'text-[11px]'
                }`}
              >
                {st.text}
              </p>
            </div>
          ))}
        </div>
        {diagram.caption && (
          <div className="mt-1.5 text-[11px] text-slate-600 break-words leading-relaxed">
            {diagram.caption}
          </div>
        )}
      </div>
    );
  }

  if (diagram.type === 'venn') {
    const svgW = compact ? 380 : 440;
    const svgH = compact ? 176 : 204;
    const cy = compact ? 98 : 114;
    const r = compact ? 52 : 62;
    const cx1 = svgW / 2 - (compact ? 36 : 42);
    const cx2 = svgW / 2 + (compact ? 36 : 42);

    const leftTitleLines = wrapSvgLines(diagram.leftLabel, 18, 2);
    const rightTitleLines = wrapSvgLines(diagram.rightLabel, 18, 2);
    const leftValLines = wrapSvgLines(diagram.leftOnly, 10, 2);
    const bothValLines = wrapSvgLines(diagram.both, 8, 2);
    const rightValLines = wrapSvgLines(diagram.rightOnly, 10, 2);

    return (
      <div
        className={`rounded-xl border border-slate-200 bg-slate-50/70 text-center print-avoid-break ${
          compact ? 'p-2.5' : 'p-3.5'
        }`}
      >
        {diagram.title && (
          <div
            className={`font-semibold tracking-wide text-slate-700 break-words ${
              compact ? 'mb-1 text-[11px]' : 'mb-1.5 text-xs'
            }`}
          >
            {diagram.title}
          </div>
        )}
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="mx-auto h-auto w-full max-w-[440px]"
          role="img"
          aria-label={diagram.title || 'Diagrama de Venn'}
        >
          <rect
            x="6"
            y="4"
            width={svgW - 12}
            height={svgH - 8}
            rx="10"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1.2"
          />
          <circle
            cx={cx1}
            cy={cy}
            r={r}
            fill="#CCFBF1"
            fillOpacity="0.65"
            stroke="#0D9488"
            strokeWidth="1.75"
          />
          <circle
            cx={cx2}
            cy={cy}
            r={r}
            fill="#E0F2FE"
            fillOpacity="0.6"
            stroke="#0284C7"
            strokeWidth="1.75"
          />

          <text
            x={cx1 - 28}
            y={leftTitleLines.length > 1 ? cy - r - 18 : cy - r - 8}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill="#0F766E"
          >
            {leftTitleLines.map((line, idx) => (
              <tspan key={idx} x={cx1 - 28} dy={idx === 0 ? 0 : 12}>
                {line}
              </tspan>
            ))}
          </text>

          <text
            x={cx2 + 28}
            y={rightTitleLines.length > 1 ? cy - r - 18 : cy - r - 8}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill="#0369A1"
          >
            {rightTitleLines.map((line, idx) => (
              <tspan key={idx} x={cx2 + 28} dy={idx === 0 ? 0 : 12}>
                {line}
              </tspan>
            ))}
          </text>

          <text
            x={cx1 - 24}
            y={leftValLines.length > 1 ? cy - 2 : cy + 4}
            textAnchor="middle"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="600"
            fill="#0F172A"
          >
            {leftValLines.map((line, idx) => (
              <tspan key={idx} x={cx1 - 24} dy={idx === 0 ? 0 : 13}>
                {line}
              </tspan>
            ))}
          </text>

          <text
            x={svgW / 2}
            y={bothValLines.length > 1 ? cy - 2 : cy + 4}
            textAnchor="middle"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="700"
            fill="#C2410C"
          >
            {bothValLines.map((line, idx) => (
              <tspan key={idx} x={svgW / 2} dy={idx === 0 ? 0 : 13}>
                {line}
              </tspan>
            ))}
          </text>

          <text
            x={cx2 + 24}
            y={rightValLines.length > 1 ? cy - 2 : cy + 4}
            textAnchor="middle"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="600"
            fill="#0F172A"
          >
            {rightValLines.map((line, idx) => (
              <tspan key={idx} x={cx2 + 24} dy={idx === 0 ? 0 : 13}>
                {line}
              </tspan>
            ))}
          </text>

          {diagram.outside && (
            <text
              x={svgW - 18}
              y={svgH - 14}
              textAnchor="end"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
              fill="#64748B"
            >
              Fora: {diagram.outside}
            </text>
          )}
        </svg>
        {diagram.caption && (
          <div className="mt-1.5 text-[11px] text-slate-600 break-words leading-relaxed">
            {diagram.caption}
          </div>
        )}
      </div>
    );
  }

  if (diagram.type === 'tree-diagram') {
    const branches = (diagram.branches || []).slice(0, 3);
    return (
      <div
        className={`rounded-xl border border-slate-200 bg-slate-50/70 print-avoid-break ${
          compact ? 'p-2.5' : 'p-3.5'
        }`}
      >
        {diagram.title && (
          <div
            className={`font-semibold tracking-wide text-slate-700 break-words ${
              compact ? 'mb-1.5 text-[11px]' : 'mb-2 text-xs'
            }`}
          >
            {diagram.title}
          </div>
        )}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 rounded-lg border border-slate-200 bg-white p-3">
          <div className="shrink-0 rounded-lg border border-teal-700 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-950 break-words max-w-full">
            {diagram.rootLabel}
          </div>
          <div className="text-slate-400 font-mono text-xs shrink-0 hidden sm:block">───▶</div>
          <div className="flex-1 w-full space-y-2 min-w-0">
            {branches.map((br, bIdx) => (
              <div key={`${br.label}-${bIdx}`} className="flex flex-wrap items-center gap-2">
                <span className="min-w-[92px] rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-900 break-words">
                  {br.label}
                </span>
                <span className="text-slate-400 font-mono text-[11px]">→</span>
                <div className="flex flex-wrap gap-1.5">
                  {(br.children || []).slice(0, 4).map((ch, cIdx) => (
                    <span
                      key={`${ch}-${cIdx}`}
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] break-words ${
                        ch.includes('?')
                          ? 'border-orange-300 bg-orange-50 font-bold text-orange-800'
                          : 'border-slate-200 bg-slate-50 font-medium text-slate-800'
                      }`}
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        {diagram.caption && (
          <div className="mt-1.5 text-[11px] text-slate-600 break-words leading-relaxed">
            {diagram.caption}
          </div>
        )}
      </div>
    );
  }

  if (diagram.type === 'balance-scale') {
    const tilt =
      diagram.status === 'left-heavier' ? -6 : diagram.status === 'right-heavier' ? 6 : 0;
    const rad = (tilt * Math.PI) / 180;
    const pivotX = 210;
    const pivotY = 24;
    const halfBeam = 105;
    const leftTipX = pivotX - halfBeam * Math.cos(rad);
    const leftTipY = pivotY - halfBeam * Math.sin(rad);
    const rightTipX = pivotX + halfBeam * Math.cos(rad);
    const rightTipY = pivotY + halfBeam * Math.sin(rad);

    return (
      <div
        className={`rounded-xl border border-slate-200 bg-slate-50/70 text-center print-avoid-break ${
          compact ? 'p-2.5' : 'p-3.5'
        }`}
      >
        {diagram.title && (
          <div
            className={`font-semibold tracking-wide text-slate-700 break-words ${
              compact ? 'mb-1 text-[11px]' : 'mb-2 text-xs'
            }`}
          >
            {diagram.title}
          </div>
        )}

        <div className="mx-auto max-w-[440px]">
          <svg
            viewBox="0 0 420 68"
            className="mx-auto block h-auto w-full"
            role="img"
            aria-label={diagram.title || 'Balança d’equilibri'}
          >
            {/* Fulcrum pillar & base */}
            <polygon
              points="186,66 234,66 210,38"
              fill="#E2E8F0"
              stroke="#475569"
              strokeWidth="1.5"
            />
            <line x1={pivotX} y1={pivotY} x2={pivotX} y2="38" stroke="#334155" strokeWidth="3" />
            {/* Hanging cords */}
            <line
              x1={leftTipX}
              y1={leftTipY}
              x2={leftTipX - 24}
              y2="67"
              stroke="#64748B"
              strokeWidth="1.3"
            />
            <line
              x1={leftTipX}
              y1={leftTipY}
              x2={leftTipX + 24}
              y2="67"
              stroke="#64748B"
              strokeWidth="1.3"
            />
            <line
              x1={rightTipX}
              y1={rightTipY}
              x2={rightTipX - 24}
              y2="67"
              stroke="#64748B"
              strokeWidth="1.3"
            />
            <line
              x1={rightTipX}
              y1={rightTipY}
              x2={rightTipX + 24}
              y2="67"
              stroke="#64748B"
              strokeWidth="1.3"
            />
            {/* Tilted beam */}
            <line
              x1={leftTipX - 10}
              y1={leftTipY - 10 * Math.tan(rad)}
              x2={rightTipX + 10}
              y2={rightTipY + 10 * Math.tan(rad)}
              stroke="#0F172A"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx={pivotX} cy={pivotY} r="4.5" fill="#0F766E" />
          </svg>

          {/* Adaptive wrapping pan cards — never clip regardless of text length */}
          <div className="grid grid-cols-2 gap-3 sm:gap-5 items-stretch">
            <div className="min-w-0 flex min-h-[40px] items-center justify-center rounded-lg border-2 border-teal-600 bg-teal-50/90 px-3 py-2 text-center font-mono text-[11.5px] sm:text-xs font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">
              {diagram.leftPan}
            </div>
            <div className="min-w-0 flex min-h-[40px] items-center justify-center rounded-lg border-2 border-orange-500 bg-orange-50/90 px-3 py-2 text-center font-mono text-[11.5px] sm:text-xs font-bold leading-snug text-orange-950 [overflow-wrap:anywhere]">
              {diagram.rightPan}
            </div>
          </div>
        </div>

        {diagram.caption && (
          <div className="mt-2 text-[11px] text-slate-600 [overflow-wrap:anywhere] whitespace-normal leading-relaxed">
            {diagram.caption}
          </div>
        )}
      </div>
    );
  }

  // number-boxes
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-slate-50/70 print-avoid-break ${
        compact ? 'p-2.5' : 'p-3.5'
      }`}
    >
      <div
        className={`font-semibold tracking-wide text-slate-700 break-words ${
          compact ? 'mb-1.5 text-[11px]' : 'mb-2.5 text-xs'
        }`}
      >
        {diagram.title}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
        {diagram.boxes.map((b, i) => (
          <div
            key={`${b.label}-${i}`}
            className={`rounded-lg border border-slate-200 bg-white ${
              compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
            }`}
          >
            <div className="text-[11px] font-medium text-slate-500 break-words">{b.label}</div>
            <div className="mt-0.5 font-mono text-xs font-semibold text-slate-900 tabular-nums break-words">
              {b.value}
            </div>
          </div>
        ))}
      </div>
      {diagram.caption && (
        <div className="mt-1.5 text-[11px] text-slate-600 break-words leading-relaxed">
          {diagram.caption}
        </div>
      )}
    </div>
  );
};
