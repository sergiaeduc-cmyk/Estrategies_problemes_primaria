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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-teal-700">
              Laboratori de Problemes · Primària (1r a 6è)
            </p>
            <h2
              id="welcome-modal-title"
              className="font-display text-xl font-bold tracking-tight text-slate-900 text-balance"
            >
              Matemàtiques amb sentit per a tots els cicles
            </h2>
            <p className="text-xs leading-relaxed text-slate-600">
              Dissenyat per a mestres d’Educació Primària a partir dels referents del CESIRE-CREAMAT, NRICH Maths, YouCubed i NCTM. Comença pel Taller o ves directament a qualsevol espai:
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tancar benvinguda"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="group flex flex-col items-start gap-1.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-left transition-colors hover:border-teal-600 hover:bg-teal-50/40 focus-visible:outline-2 focus-visible:outline-teal-700"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-slate-900 group-hover:text-teal-900">
                    <Icon className="h-4 w-4 shrink-0 text-teal-700" />
                    <span>{item.title}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700" />
                </div>
                <p className="text-xs leading-relaxed text-slate-600">{item.description}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600">
          <strong className="font-semibold text-slate-800">Les teves dades són privades al navegador:</strong>{' '}
          els reptes i dossiers que creïs es desen automàticament al teu dispositiu. Si vols passar-los a un altre ordinador o compartir-los amb el claustre, fes servir <span className="font-medium text-slate-800">Exportar / Importar JSON</span> al Banc de Reptes.
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-[11px] text-slate-500">
            Aquest missatge només es mostra la primera vegada que entres.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <span>Entesos, comencem</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
