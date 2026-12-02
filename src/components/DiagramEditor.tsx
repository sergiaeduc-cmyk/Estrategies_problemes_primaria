import React from 'react';
import {Sparkles} from 'lucide-react';
import type {DiagramConfig} from '../types/gimcamatica';

interface DiagramEditorProps {
  diagram: DiagramConfig;
  onChange: (diagram: DiagramConfig) => void;
  onRegenerateDiagram?: () => void;
  isRegeneratingDiagram?: boolean;
}

const DIAGRAM_TYPES: {type: DiagramConfig['type']; label: string}[] = [
  {type: 'number-boxes', label: 'Targetes de dades'},
  {type: 'bars', label: 'Gràfic de barres'},
  {type: 'number-line', label: 'Recta numèrica'},
  {type: 'double-entry-table', label: 'Taula doble entrada'},
  {type: 'polya-scheme', label: 'Esquema de Pólya'},
  {type: 'venn', label: 'Diagrama de Venn'},
  {type: 'tree-diagram', label: 'Diagrama d’arbre'},
  {type: 'balance-scale', label: 'Balança d’equilibri'},
  {type: 'grid-coords', label: 'Eix de coordenades'},
  {type: 'l-shape', label: 'Figura en L (àrea)'},
  {type: 'score-rules', label: 'Regles i punts'},
  {type: 'flow-inverse', label: 'Flux invers (%)'},
  {type: 'color-items', label: 'Elements de colors'},
  {type: 'step-target', label: 'Estimació i opcions'},
  {type: 'led-frames', label: 'Marcs de píxels LED'},
  {type: 'image', label: 'Imatge o pòster'},
  {type: 'none', label: 'Sense diagrama'},
];

export function createDefaultDiagram(type: DiagramConfig['type']): DiagramConfig {
  switch (type) {
    case 'bars':
      return {
        type: 'bars',
        title: 'Comparativa de dades',
        items: [
          {label: 'Opció A', value: 45, unit: 'u.'},
          {label: 'Opció B', value: 30, unit: 'u.'},
          {label: 'Opció C', value: 25, unit: 'u.'},
        ],
      };
    case 'grid-coords':
      return {
        type: 'grid-coords',
        startX: -2,
        startY: 1,
        dx: 4,
        dy: -3,
        caption: 'Situa el punt inicial i marca el recorregut',
      };
    case 'l-shape':
      return {
        type: 'l-shape',
        outerW: 6,
        outerH: 4,
        cutW: 2,
        cutH: 2,
        unit: 'm',
        label: 'Figura composta en L',
      };
    case 'score-rules':
      return {
        type: 'score-rules',
        title: 'Regles de puntuació',
        rules: [
          {label: 'Encert', points: '+4 punts', summary: '3 vegades'},
          {label: 'Comodí', points: '+1 punt', summary: '2 vegades'},
          {label: 'Error', points: '−2 punts', summary: '1 vegada'},
        ],
        footer: 'Escriu una expressió única',
      };
    case 'flow-inverse':
      return {
        type: 'flow-inverse',
        startLabel: 'VALOR INICIAL: ?',
        operationLabel: '− 20%',
        endLabel: 'FINAL: 36 €',
        caption: 'Desfés el pas cap enrere',
      };
    case 'color-items':
      return {
        type: 'color-items',
        title: 'Elements a la caixa',
        colors: [
          {name: 'BLAU', hex: '#0284C7'},
          {name: 'ROSA', hex: '#DB2777'},
          {name: 'GROC', hex: '#EAB308'},
        ],
        caption: 'Imagina el pitjor cas possible',
      };
    case 'step-target':
      return {
        type: 'step-target',
        bigValue: '7.200 passes',
        subLabel: '× 0,70 m cada passa',
        options: ['2 km', '5 km', '10 km'],
        caption: 'Estima l’ordre de magnitud',
      };
    case 'led-frames':
      return {
        type: 'led-frames',
        frames: [3, 4, 5],
        caption: 'Només s’encenen els píxels de la vora',
      };
    case 'number-boxes':
      return {
        type: 'number-boxes',
        title: 'Dades clau del repte',
        boxes: [
          {label: 'Dada 1', value: '12 unitats'},
          {label: 'Condició', value: 'Múltiple de 3'},
          {label: 'Pregunta', value: 'Quantes combinacions?'},
        ],
        caption: 'Observa i organitza les dades',
      };
    case 'number-line':
      return {
        type: 'number-line',
        title: 'Recta numèrica',
        min: -4,
        max: 8,
        step: 2,
        markers: [
          {value: -2, label: 'Inici (−2)'},
          {value: 6, label: 'Final (?)'},
        ],
        caption: 'Situa els valors sobre la recta numèrica',
      };
    case 'double-entry-table':
      return {
        type: 'double-entry-table',
        title: 'Taula de doble entrada',
        cornerLabel: 'Grup / Sessió',
        colHeaders: ['Matí', 'Tarda', 'Total'],
        rowHeaders: ['6è A', '6è B'],
        cells: [
          ['14', '?', '26'],
          ['?', '18', '31'],
        ],
        caption: 'Completa les caselles buides a partir de les relacions de l’enunciat',
      };
    case 'polya-scheme':
      return {
        type: 'polya-scheme',
        title: 'Esquema de resolució de Pólya',
        understand: 'Anota les dades conegudes, les unitats i la pregunta exacta.',
        plan: 'Tria l’estratègia més adient i planteja els passos previs.',
        execute: 'Desenvolupa el càlcul, esquema o taula pas a pas.',
        verify: 'Comprova el resultat i verifica si respon al que demana el repte.',
        caption: 'Guia visual de les 4 fases de Pólya per resoldre el repte',
      };
    case 'venn':
      return {
        type: 'venn',
        title: 'Classificació en dos conjunts',
        leftLabel: 'Grup A',
        rightLabel: 'Grup B',
        leftOnly: '12',
        both: '?',
        rightOnly: '9',
        outside: '4',
        caption: 'Relaciona les zones del diagrama de Venn amb el total',
      };
    case 'tree-diagram':
      return {
        type: 'tree-diagram',
        title: 'Opcions possibles',
        rootLabel: 'Inici',
        branches: [
          {label: 'Camí A', children: ['Opció 1', 'Opció 2']},
          {label: 'Camí B', children: ['Opció 1', 'Opció 2']},
        ],
        caption: 'Segueix totes les branques per comptar les combinacions',
      };
    case 'balance-scale':
      return {
        type: 'balance-scale',
        title: 'Equilibri de la balança',
        leftPan: '2x + 3',
        rightPan: '11',
        status: 'balanced',
        caption: 'Mantingues la igualtat als dos plats per trobar el valor',
      };
    case 'image':
      return {
        type: 'image',
        src: '',
        caption: 'Imatge de suport del repte',
      };
    default:
      return {type: 'none'};
  }
}

export const DiagramEditor: React.FC<DiagramEditorProps> = ({
  diagram,
  onChange,
  onRegenerateDiagram,
  isRegeneratingDiagram = false,
}) => {
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({
          type: 'image',
          src: reader.result,
          caption: file.name.replace(/\.[^.]+$/, ''),
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="block text-xs font-semibold text-slate-700">
            Tipus d’esquema visual a la fitxa
          </label>
          {onRegenerateDiagram && (
            <button
              type="button"
              onClick={onRegenerateDiagram}
              disabled={isRegeneratingDiagram}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {isRegeneratingDiagram
                  ? 'Adaptant esquema...'
                  : 'Regenerar esquema amb Gemini'}
              </span>
            </button>
          )}
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {DIAGRAM_TYPES.map((dt) => {
            const active = diagram.type === dt.type;
            return (
              <button
                key={dt.type}
                type="button"
                onClick={() => onChange(createDefaultDiagram(dt.type))}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-teal-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {dt.label}
              </button>
            );
          })}
        </div>
      </div>

      {diagram.type === 'number-boxes' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <input
            type="text"
            value={diagram.title}
            onChange={(e) => onChange({...diagram, title: e.target.value})}
            placeholder="Títol de les targetes"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
          <div className="space-y-1.5">
            {diagram.boxes.map((b, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  value={b.label}
                  onChange={(e) => {
                    const next = [...diagram.boxes];
                    next[idx] = {...next[idx], label: e.target.value};
                    onChange({...diagram, boxes: next});
                  }}
                  placeholder="Etiqueta"
                  className="col-span-5 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                />
                <input
                  type="text"
                  value={b.value}
                  onChange={(e) => {
                    const next = [...diagram.boxes];
                    next[idx] = {...next[idx], value: e.target.value};
                    onChange({...diagram, boxes: next});
                  }}
                  placeholder="Valor"
                  className="col-span-5 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = diagram.boxes.filter((_, i) => i !== idx);
                    onChange({...diagram, boxes: next});
                  }}
                  className="col-span-2 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
                >
                  Treure
                </button>
              </div>
            ))}
            {diagram.boxes.length < 4 && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...diagram,
                    boxes: [...diagram.boxes, {label: 'Nova dada', value: '?'}],
                  })
                }
                className="text-xs font-medium text-teal-700 hover:underline"
              >
                + Afegir targeta de dada
              </button>
            )}
          </div>
          <input
            type="text"
            value={diagram.caption}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu explicatiu"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'bars' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <input
            type="text"
            value={diagram.title}
            onChange={(e) => onChange({...diagram, title: e.target.value})}
            placeholder="Títol del gràfic"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
          {diagram.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-1.5">
              <input
                type="text"
                value={item.label}
                onChange={(e) => {
                  const next = [...diagram.items];
                  next[idx] = {...next[idx], label: e.target.value};
                  onChange({...diagram, items: next});
                }}
                placeholder="Etiqueta"
                className="col-span-5 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
              />
              <input
                type="number"
                value={item.value}
                onChange={(e) => {
                  const next = [...diagram.items];
                  next[idx] = {...next[idx], value: Number(e.target.value) || 0};
                  onChange({...diagram, items: next});
                }}
                placeholder="Valor"
                className="col-span-3 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
              <input
                type="text"
                value={item.unit}
                onChange={(e) => {
                  const next = [...diagram.items];
                  next[idx] = {...next[idx], unit: e.target.value};
                  onChange({...diagram, items: next});
                }}
                placeholder="Unit."
                className="col-span-2 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
              />
              {diagram.items.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...diagram,
                      items: diagram.items.filter((_, i) => i !== idx),
                    })
                  }
                  className="col-span-2 rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[11px] text-slate-600 hover:bg-slate-100"
                >
                  Treure
                </button>
              )}
            </div>
          ))}
          {diagram.items.length < 4 && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...diagram,
                  items: [
                    ...diagram.items,
                    {label: `Opció ${diagram.items.length + 1}`, value: 20, unit: 'u.'},
                  ],
                })
              }
              className="text-xs font-medium text-teal-700 hover:underline"
            >
              + Afegir barra
            </button>
          )}
        </div>
      )}

      {diagram.type === 'grid-coords' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-slate-600">
              Inici X (-5 a 5)
              <input
                type="number"
                min={-5}
                max={5}
                value={diagram.startX}
                onChange={(e) =>
                  onChange({
                    ...diagram,
                    startX: Math.max(-5, Math.min(5, Number(e.target.value) || 0)),
                  })
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="text-xs text-slate-600">
              Inici Y (-5 a 5)
              <input
                type="number"
                min={-5}
                max={5}
                value={diagram.startY}
                onChange={(e) =>
                  onChange({
                    ...diagram,
                    startY: Math.max(-5, Math.min(5, Number(e.target.value) || 0)),
                  })
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="text-xs text-slate-600">
              Desplaçament X
              <input
                type="number"
                value={diagram.dx}
                onChange={(e) => onChange({...diagram, dx: Number(e.target.value) || 0})}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="text-xs text-slate-600">
              Desplaçament Y
              <input
                type="number"
                value={diagram.dy}
                onChange={(e) => onChange({...diagram, dy: Number(e.target.value) || 0})}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
            </label>
          </div>
          <input
            type="text"
            value={diagram.caption ?? ''}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu explicatiu"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'l-shape' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <div className="grid grid-cols-12 gap-2">
            <input
              type="text"
              value={diagram.label}
              onChange={(e) => onChange({...diagram, label: e.target.value})}
              placeholder="Títol de la figura"
              className="col-span-9 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            />
            <input
              type="text"
              value={diagram.unit}
              onChange={(e) => onChange({...diagram, unit: e.target.value})}
              placeholder="Unitat"
              className="col-span-3 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-slate-600">
              Amplada total
              <input
                type="number"
                min={2}
                max={20}
                value={diagram.outerW}
                onChange={(e) => {
                  const nextOuterW = Math.max(2, Math.min(20, Number(e.target.value) || 2));
                  onChange({
                    ...diagram,
                    outerW: nextOuterW,
                    cutW: Math.min(diagram.cutW, nextOuterW - 1),
                  });
                }}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="text-xs text-slate-600">
              Alçada total
              <input
                type="number"
                min={2}
                max={20}
                value={diagram.outerH}
                onChange={(e) => {
                  const nextOuterH = Math.max(2, Math.min(20, Number(e.target.value) || 2));
                  onChange({
                    ...diagram,
                    outerH: nextOuterH,
                    cutH: Math.min(diagram.cutH, nextOuterH - 1),
                  });
                }}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="text-xs text-slate-600">
              Retall amplada
              <input
                type="number"
                min={1}
                max={Math.max(1, diagram.outerW - 1)}
                value={diagram.cutW}
                onChange={(e) =>
                  onChange({
                    ...diagram,
                    cutW: Math.max(1, Math.min(diagram.outerW - 1, Number(e.target.value) || 1)),
                  })
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="text-xs text-slate-600">
              Retall alçada
              <input
                type="number"
                min={1}
                max={Math.max(1, diagram.outerH - 1)}
                value={diagram.cutH}
                onChange={(e) =>
                  onChange({
                    ...diagram,
                    cutH: Math.max(1, Math.min(diagram.outerH - 1, Number(e.target.value) || 1)),
                  })
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
            </label>
          </div>
        </div>
      )}

      {diagram.type === 'flow-inverse' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={diagram.startLabel}
              onChange={(e) => onChange({...diagram, startLabel: e.target.value})}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            />
            <input
              type="text"
              value={diagram.operationLabel}
              onChange={(e) => onChange({...diagram, operationLabel: e.target.value})}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            />
            <input
              type="text"
              value={diagram.endLabel}
              onChange={(e) => onChange({...diagram, endLabel: e.target.value})}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            />
          </div>
          <input
            type="text"
            value={diagram.caption ?? ''}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu explicatiu"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'step-target' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={diagram.bigValue}
              onChange={(e) => onChange({...diagram, bigValue: e.target.value})}
              placeholder="Valor gran"
              className="rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
            />
            <input
              type="text"
              value={diagram.subLabel}
              onChange={(e) => onChange({...diagram, subLabel: e.target.value})}
              placeholder="Factor o mesura"
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            />
          </div>
          <input
            type="text"
            value={diagram.options.join(', ')}
            onChange={(e) =>
              onChange({
                ...diagram,
                options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
              })
            }
            placeholder="Opcions separades per comes (ex: 2 km, 5 km, 10 km)"
            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
          />
          <input
            type="text"
            value={diagram.caption ?? ''}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu explicatiu"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'led-frames' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <label className="block text-xs text-slate-600">
            Mides dels marcs (separades per comes, màx 8)
            <input
              type="text"
              value={diagram.frames.join(', ')}
              onChange={(e) => {
                const nums = e.target.value
                  .split(',')
                  .map((s) => Math.min(8, Math.max(2, Number(s.trim()) || 3)))
                  .slice(0, 4);
                if (nums.length > 0) onChange({...diagram, frames: nums});
              }}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
            />
          </label>
          <input
            type="text"
            value={diagram.caption ?? ''}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu explicatiu"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'score-rules' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <input
            type="text"
            value={diagram.title}
            onChange={(e) => onChange({...diagram, title: e.target.value})}
            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
          />
          {diagram.rules.map((r, idx) => (
            <div key={idx} className="grid grid-cols-3 gap-1.5">
              <input
                type="text"
                value={r.label}
                onChange={(e) => {
                  const next = [...diagram.rules];
                  next[idx] = {...next[idx], label: e.target.value};
                  onChange({...diagram, rules: next});
                }}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
              />
              <input
                type="text"
                value={r.points}
                onChange={(e) => {
                  const next = [...diagram.rules];
                  next[idx] = {...next[idx], points: e.target.value};
                  onChange({...diagram, rules: next});
                }}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
              <input
                type="text"
                value={r.summary}
                onChange={(e) => {
                  const next = [...diagram.rules];
                  next[idx] = {...next[idx], summary: e.target.value};
                  onChange({...diagram, rules: next});
                }}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
              />
            </div>
          ))}
          <input
            type="text"
            value={diagram.footer ?? ''}
            onChange={(e) => onChange({...diagram, footer: e.target.value})}
            placeholder="Peu o consigna final"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'color-items' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <input
            type="text"
            value={diagram.title}
            onChange={(e) => onChange({...diagram, title: e.target.value})}
            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
          />
          <div className="grid grid-cols-3 gap-2">
            {diagram.colors.map((c, idx) => (
              <div key={idx} className="flex items-center gap-1">
                <input
                  type="color"
                  value={c.hex}
                  onChange={(e) => {
                    const next = [...diagram.colors];
                    next[idx] = {...next[idx], hex: e.target.value};
                    onChange({...diagram, colors: next});
                  }}
                  className="h-7 w-7 cursor-pointer rounded border border-slate-300"
                />
                <input
                  type="text"
                  value={c.name}
                  onChange={(e) => {
                    const next = [...diagram.colors];
                    next[idx] = {...next[idx], name: e.target.value};
                    onChange({...diagram, colors: next});
                  }}
                  className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                />
              </div>
            ))}
          </div>
          <input
            type="text"
            value={diagram.caption ?? ''}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu explicatiu"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'number-line' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <input
            type="text"
            value={diagram.title}
            onChange={(e) => onChange({...diagram, title: e.target.value})}
            placeholder="Títol de la recta numèrica"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
          <div className="grid grid-cols-3 gap-2">
            <label className="text-xs text-slate-600">
              Mínim
              <input
                type="number"
                value={diagram.min}
                onChange={(e) => {
                  const nextMin = Number(e.target.value);
                  if (!Number.isFinite(nextMin)) return;
                  onChange({
                    ...diagram,
                    min: nextMin,
                    max: diagram.max <= nextMin ? nextMin + 10 : diagram.max,
                  });
                }}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="text-xs text-slate-600">
              Màxim
              <input
                type="number"
                value={diagram.max}
                onChange={(e) => {
                  const rawMax = Number(e.target.value);
                  if (!Number.isFinite(rawMax)) return;
                  onChange({
                    ...diagram,
                    max: rawMax <= diagram.min ? diagram.min + 1 : rawMax,
                  });
                }}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="text-xs text-slate-600">
              Salt
              <input
                type="number"
                step="any"
                min={0.1}
                value={diagram.step}
                onChange={(e) => {
                  const rawStep = Number(e.target.value);
                  onChange({
                    ...diagram,
                    step: Number.isFinite(rawStep) && rawStep > 0 ? rawStep : 1,
                  });
                }}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
              />
            </label>
          </div>
          <div className="space-y-1.5">
            {diagram.markers.map((m, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input
                  type="number"
                  step="any"
                  value={m.value}
                  onChange={(e) => {
                    const next = [...diagram.markers];
                    next[idx] = {...next[idx], value: Number(e.target.value) || 0};
                    onChange({...diagram, markers: next});
                  }}
                  placeholder="Valor"
                  className="col-span-4 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
                />
                <input
                  type="text"
                  value={m.label}
                  onChange={(e) => {
                    const next = [...diagram.markers];
                    next[idx] = {...next[idx], label: e.target.value};
                    onChange({...diagram, markers: next});
                  }}
                  placeholder="Etiqueta del punt"
                  className="col-span-6 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...diagram,
                      markers: diagram.markers.filter((_, i) => i !== idx),
                    })
                  }
                  className="col-span-2 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
                >
                  Treure
                </button>
              </div>
            ))}
            {diagram.markers.length < 4 && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...diagram,
                    markers: [...diagram.markers, {value: diagram.min, label: 'Punt'}],
                  })
                }
                className="text-xs font-medium text-teal-700 hover:underline"
              >
                + Afegir marca a la recta
              </button>
            )}
          </div>
          <input
            type="text"
            value={diagram.caption}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu explicatiu"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'double-entry-table' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={diagram.title}
              onChange={(e) => onChange({...diagram, title: e.target.value})}
              placeholder="Títol de la taula"
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            />
            <input
              type="text"
              value={diagram.cornerLabel}
              onChange={(e) => onChange({...diagram, cornerLabel: e.target.value})}
              placeholder="Etiqueta cantonada"
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr>
                  <th className="p-1 text-left text-[11px] font-medium text-slate-500">Files \ Cols</th>
                  {diagram.colHeaders.map((col, cIdx) => (
                    <th key={cIdx} className="p-1">
                      <input
                        type="text"
                        value={col}
                        onChange={(e) => {
                          const next = [...diagram.colHeaders];
                          next[cIdx] = e.target.value;
                          onChange({...diagram, colHeaders: next});
                        }}
                        className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-center text-[11px] font-semibold"
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {diagram.rowHeaders.map((row, rIdx) => (
                  <tr key={rIdx}>
                    <td className="p-1">
                      <input
                        type="text"
                        value={row}
                        onChange={(e) => {
                          const next = [...diagram.rowHeaders];
                          next[rIdx] = e.target.value;
                          onChange({...diagram, rowHeaders: next});
                        }}
                        className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-[11px] font-semibold"
                      />
                    </td>
                    {diagram.colHeaders.map((_, cIdx) => (
                      <td key={cIdx} className="p-1">
                        <input
                          type="text"
                          value={diagram.cells[rIdx]?.[cIdx] ?? ''}
                          onChange={(e) => {
                            const nextCells = diagram.rowHeaders.map((__, ri) =>
                              diagram.colHeaders.map((___, ci) => diagram.cells[ri]?.[ci] ?? ''),
                            );
                            nextCells[rIdx][cIdx] = e.target.value;
                            onChange({...diagram, cells: nextCells});
                          }}
                          className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-center font-mono text-[11px]"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            {diagram.rowHeaders.length < 4 && (
              <button
                type="button"
                onClick={() => {
                  const newRowIdx = diagram.rowHeaders.length + 1;
                  onChange({
                    ...diagram,
                    rowHeaders: [...diagram.rowHeaders, `Fila ${newRowIdx}`],
                    cells: [...diagram.cells, diagram.colHeaders.map(() => '?')],
                  });
                }}
                className="font-medium text-teal-700 hover:underline"
              >
                + Afegir fila
              </button>
            )}
            {diagram.rowHeaders.length > 2 && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...diagram,
                    rowHeaders: diagram.rowHeaders.slice(0, -1),
                    cells: diagram.cells.slice(0, -1),
                  })
                }
                className="font-medium text-slate-600 hover:underline"
              >
                − Treure fila
              </button>
            )}
            {diagram.colHeaders.length < 4 && (
              <button
                type="button"
                onClick={() => {
                  const newColIdx = diagram.colHeaders.length + 1;
                  onChange({
                    ...diagram,
                    colHeaders: [...diagram.colHeaders, `Col ${newColIdx}`],
                    cells: diagram.cells.map((row) => [...row, '?']),
                  });
                }}
                className="font-medium text-teal-700 hover:underline"
              >
                + Afegir columna
              </button>
            )}
            {diagram.colHeaders.length > 2 && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...diagram,
                    colHeaders: diagram.colHeaders.slice(0, -1),
                    cells: diagram.cells.map((row) => row.slice(0, -1)),
                  })
                }
                className="font-medium text-slate-600 hover:underline"
              >
                − Treure columna
              </button>
            )}
          </div>
          <input
            type="text"
            value={diagram.caption}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu explicatiu"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'polya-scheme' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <input
            type="text"
            value={diagram.title}
            onChange={(e) => onChange({...diagram, title: e.target.value})}
            placeholder="Títol de l’esquema de Pólya"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600">
              1. Comprendre
              <input
                type="text"
                value={diagram.understand}
                onChange={(e) => onChange({...diagram, understand: e.target.value})}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              2. Planificar
              <input
                type="text"
                value={diagram.plan}
                onChange={(e) => onChange({...diagram, plan: e.target.value})}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              3. Executar
              <input
                type="text"
                value={diagram.execute}
                onChange={(e) => onChange({...diagram, execute: e.target.value})}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              4. Comprovar
              <input
                type="text"
                value={diagram.verify}
                onChange={(e) => onChange({...diagram, verify: e.target.value})}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
              />
            </label>
          </div>
          <input
            type="text"
            value={diagram.caption}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu explicatiu"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'venn' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <input
            type="text"
            value={diagram.title}
            onChange={(e) => onChange({...diagram, title: e.target.value})}
            placeholder="Títol del diagrama de Venn"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={diagram.leftLabel}
              onChange={(e) => onChange({...diagram, leftLabel: e.target.value})}
              placeholder="Nom conjunt esquerre"
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            />
            <input
              type="text"
              value={diagram.rightLabel}
              onChange={(e) => onChange({...diagram, rightLabel: e.target.value})}
              placeholder="Nom conjunt dret"
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            />
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <label className="text-[11px] text-slate-600">
              Només esq.
              <input
                type="text"
                value={diagram.leftOnly}
                onChange={(e) => onChange({...diagram, leftOnly: e.target.value})}
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 font-mono text-xs"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Comú (A∩B)
              <input
                type="text"
                value={diagram.both}
                onChange={(e) => onChange({...diagram, both: e.target.value})}
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 font-mono text-xs"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Només dret
              <input
                type="text"
                value={diagram.rightOnly}
                onChange={(e) => onChange({...diagram, rightOnly: e.target.value})}
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 font-mono text-xs"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Fora
              <input
                type="text"
                value={diagram.outside ?? ''}
                onChange={(e) => onChange({...diagram, outside: e.target.value})}
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 font-mono text-xs"
              />
            </label>
          </div>
          <input
            type="text"
            value={diagram.caption}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu explicatiu"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'tree-diagram' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={diagram.title}
              onChange={(e) => onChange({...diagram, title: e.target.value})}
              placeholder="Títol de l’arbre"
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            />
            <input
              type="text"
              value={diagram.rootLabel}
              onChange={(e) => onChange({...diagram, rootLabel: e.target.value})}
              placeholder="Node inicial"
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            />
          </div>
          {diagram.branches.map((br, bIdx) => (
            <div key={bIdx} className="grid grid-cols-12 gap-1.5">
              <input
                type="text"
                value={br.label}
                onChange={(e) => {
                  const next = [...diagram.branches];
                  next[bIdx] = {...next[bIdx], label: e.target.value};
                  onChange({...diagram, branches: next});
                }}
                placeholder="Branca"
                className="col-span-4 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium"
              />
              <input
                type="text"
                value={br.children.join(', ')}
                onChange={(e) => {
                  const next = [...diagram.branches];
                  next[bIdx] = {
                    ...next[bIdx],
                    children: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  };
                  onChange({...diagram, branches: next});
                }}
                placeholder="Subopcions separades per comes"
                className="col-span-8 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
              />
            </div>
          ))}
          <input
            type="text"
            value={diagram.caption}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu explicatiu"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'balance-scale' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <input
            type="text"
            value={diagram.title}
            onChange={(e) => onChange({...diagram, title: e.target.value})}
            placeholder="Títol de la balança"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={diagram.leftPan}
              onChange={(e) => onChange({...diagram, leftPan: e.target.value})}
              placeholder="Plat esquerre"
              className="rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
            />
            <select
              value={diagram.status}
              onChange={(e) =>
                onChange({
                  ...diagram,
                  status: e.target.value as 'balanced' | 'left-heavier' | 'right-heavier',
                })
              }
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            >
              <option value="balanced">Equilibrada (=)</option>
              <option value="left-heavier">Pesa més esq.</option>
              <option value="right-heavier">Pesa més dret</option>
            </select>
            <input
              type="text"
              value={diagram.rightPan}
              onChange={(e) => onChange({...diagram, rightPan: e.target.value})}
              placeholder="Plat dret"
              className="rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
            />
          </div>
          <input
            type="text"
            value={diagram.caption}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu explicatiu"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {diagram.type === 'image' && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <label className="block text-xs text-slate-600">
            Puja una imatge, fotografia o dibuix des del teu dispositiu:
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border file:border-slate-300 file:bg-white file:px-3 file:py-1 file:text-xs file:font-medium"
            />
          </label>
          <input
            type="text"
            value={diagram.caption}
            onChange={(e) => onChange({...diagram, caption: e.target.value})}
            placeholder="Peu de foto"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}
    </div>
  );
};
