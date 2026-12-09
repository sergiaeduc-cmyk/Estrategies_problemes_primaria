import React, {useEffect} from 'react';
import {
  ArrowRight,
  BookOpen,
  FolderOpen,
  Presentation,
  SlidersHorizontal,
  X,
} from 'lucide-react';

export type WelcomeTargetView = 'generator' | 'bank' | 'board' | 'resources';

interface WelcomeModalProps {
  onClose: () => void;
  onNavigate: (view: WelcomeTargetView) => void;
}

const SECTIONS: {
  id: WelcomeTargetView;
  title: string;
  description: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {
    id: 'generator',
    title: '1. Taller (Repte i Fitxa A4)',
    description:
      'Treballeu en 2 passos clars: dissenyeu reptes de 1r a 6è amb estratègies prioritàries i versions multinivell, i maqueteu la fitxa A4 o PDF.',
    icon: SlidersHorizontal,
  },
  {
    id: 'bank',
    title: '2. Banc i Dossiers',
    description:
      'Filtra reptes per cicle, curs o procés del Decret 175/2022, crea dossiers d’aula amb manipulatius i guia docent, i imprimeix-los.',
    icon: FolderOpen,
  },
  {
    id: 'board',
    title: '3. Pissarra (Notice & Wonder)',
    description:
      'Projecta el repte en 3 fases progressives (sense nombres, dades i repte complet) amb pistes esglaonades i extensió de sostre alt.',
    icon: Presentation,
  },
  {
    id: 'resources',
    title: '4. Recursos i Didàctica',
    description:
      'Explora els 4 processos curriculars, la Guia de Didàctica a l’Aula (5 pràctiques, rutines, CPA i avaluació formativa), el Mapa Curricular i les fonts.',
    icon: BookOpen,
  },
];

export const WelcomeModal: React.FC<WelcomeModalProps> = ({onClose, onNavigate}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E7E0D3] bg-[#FFFDF9] p-5 shadow-xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
              Laboratori de Problemes · Primària (1r a 6è)
            </p>
            <h2
              id="welcome-modal-title"
              className="pt-1 font-display text-xl font-bold tracking-tight text-[#1F2429] text-balance"
            >
              Matemàtiques amb sentit per a tots els cicles
            </h2>
            <p className="text-xs leading-relaxed text-stone-600">
              Dissenyat per a mestres d’Educació Primària a partir dels referents del CESIRE-CREAMAT, NRICH Maths, YouCubed i NCTM. Comença pel Taller o ves directament a qualsevol espai:
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tancar benvinguda"
            className="shrink-0 rounded-xl p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SECTIONS.map((item, idx) => {
            const Icon = item.icon;
            const palettes = [
              {card: 'border-teal-200/80 bg-teal-50/55 hover:border-teal-500 hover:bg-teal-50', icon: 'bg-teal-600 text-white'},
              {card: 'border-amber-200/80 bg-amber-50/55 hover:border-amber-500 hover:bg-amber-50', icon: 'bg-amber-500 text-white'},
              {card: 'border-sky-200/80 bg-sky-50/55 hover:border-sky-500 hover:bg-sky-50', icon: 'bg-sky-600 text-white'},
              {card: 'border-orange-200/80 bg-orange-50/55 hover:border-orange-500 hover:bg-orange-50', icon: 'bg-orange-500 text-white'},
            ];
            const pal = palettes[idx % palettes.length];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`group flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-left transition-all ${pal.card}`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-[#1F2429]">
                    <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${pal.icon}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span>{item.title}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-stone-800" />
                </div>
                <p className="text-xs leading-relaxed text-stone-600">{item.description}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-5 rounded-2xl border border-[#E7E0D3] bg-[#F7F2E8] px-3.5 py-2.5 text-[11px] leading-relaxed text-stone-600">
          <strong className="font-semibold text-stone-800">Les teves dades són privades al navegador:</strong>{' '}
          els reptes i dossiers que creïs es desen automàticament al teu dispositiu. Si vols passar-los a un altre ordinador o compartir-los amb el claustre, fes servir <span className="font-medium text-stone-800">Compartir enllaç</span> o <span className="font-medium text-stone-800">Exportar JSON</span>.
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECE5D8] pt-4">
          <p className="text-[11px] text-stone-500">
            Aquest missatge només es mostra la primera vegada que entres.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-orange-700"
          >
            <span>Entesos, comencem</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
