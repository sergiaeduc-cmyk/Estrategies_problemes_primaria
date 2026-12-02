import React from 'react';
import {BookOpen, ExternalLink, Sparkles} from 'lucide-react';
import {
  INTEREST_THEMES_2026,
  PEDAGOGICAL_SOURCES,
  PRIMARY_CYCLES,
} from '../data/gimcamaticaData';

export const PedagogicalSourcesView: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Pedagogical Sources & Research Foundation */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-6">
        <div className="max-w-3xl space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>Fonamentació didàctica i fonts de referència</span>
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            D’on surten les idees del Laboratori de Problemes?
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            L’enfocament d’aquesta aplicació integra aportacions contrastades de programes i institucions referents en matemàtiques amb sentit a Educació Primària, traduïdes directament a eines pràctiques per al dia a dia del mestre.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-6 border-t border-slate-100 pt-5 md:grid-cols-2">
          {PEDAGOGICAL_SOURCES.map((source) => (
            <article
              key={source.id}
              className="flex flex-col justify-between border-b border-slate-100 pb-5 space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-teal-800">
                      {source.organization} · <span className="font-normal text-slate-500">{source.category}</span>
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-bold text-slate-900">
                      {source.title}
                    </h3>
                  </div>
                  {source.url && (
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-teal-500 hover:text-teal-800"
                    >
                      <span>Consultar</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-slate-600">{source.summary}</p>
              </div>

              <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700">
                <span className="font-semibold text-teal-900">Aplicació a l’eina: </span>
                {source.appContribution}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 2026 Student Interest Themes Catalog by Cycle */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-5">
        <div className="max-w-3xl space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>Contextualització actualitzada 2026</span>
          </div>
          <h3 className="font-display text-xl font-bold text-slate-900">
            Temàtiques d’interès de l’alumnat de Primària per cicle
          </h3>
          <p className="text-xs leading-relaxed text-slate-600">
            A més de contextos quotidians universals i de l’opció d’indicar la teva pròpia escola o municipi, el generador fa servir temàtiques actuals de l’any 2026 calibrades a cada edat.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 border-t border-slate-100 pt-4 lg:grid-cols-3">
          {PRIMARY_CYCLES.map((cycle) => {
            const themes = INTEREST_THEMES_2026.filter((t) => t.cycles.includes(cycle.id));
            return (
              <div key={cycle.id} className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
                  <div className="font-display text-base font-bold text-slate-900">
                    {cycle.name}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {cycle.ageRange}
                  </div>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-700">
                  {themes.map((theme) => (
                    <li key={theme.id} className="leading-relaxed">
                      <span className="font-semibold text-slate-900">{theme.label}: </span>
                      <span className="text-slate-600">{theme.promptDescription}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
