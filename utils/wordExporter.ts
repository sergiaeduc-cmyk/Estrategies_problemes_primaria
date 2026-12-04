import {getCycleForLevel, getCycleInfo, MATH_TOPICS, STRATEGIES} from '../data/gimcamaticaData';
import type {Challenge, WorksheetOptions} from '../types/gimcamatica';

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildDiagramTextSummary(challenge: Challenge): string {
  const d = challenge.diagram;
  if (!d || d.type === 'none') return '';
  switch (d.type) {
    case 'bars':
      return `<div class="box"><strong>${escapeHtml(d.title)}</strong><ul>${d.items
        .map((it) => `<li>${escapeHtml(it.label)}: <strong>${it.value} ${escapeHtml(it.unit)}</strong></li>`)
        .join('')}</ul></div>`;
    case 'number-boxes':
      return `<div class="box"><strong>${escapeHtml(d.title)}</strong><table class="data-table"><tr>${d.boxes
        .map((b) => `<th>${escapeHtml(b.label)}</th>`)
        .join('')}</tr><tr>${d.boxes
        .map((b) => `<td>${escapeHtml(b.value)}</td>`)
        .join('')}</tr></table>${d.caption ? `<p class="caption">${escapeHtml(d.caption)}</p>` : ''}</div>`;
    case 'double-entry-table':
      return `<div class="box"><strong>${escapeHtml(d.title)}</strong><table class="data-table"><tr><th>${escapeHtml(
        d.cornerLabel,
      )}</th>${d.colHeaders.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>${d.rowHeaders
        .map(
          (rh, rIdx) =>
            `<tr><th>${escapeHtml(rh)}</th>${(d.cells[rIdx] ?? [])
              .map((cell) => `<td>${escapeHtml(cell)}</td>`)
              .join('')}</tr>`,
        )
        .join('')}</table>${d.caption ? `<p class="caption">${escapeHtml(d.caption)}</p>` : ''}</div>`;
    case 'score-rules':
      return `<div class="box"><strong>${escapeHtml(d.title)}</strong><ul>${d.rules
        .map((r) => `<li><strong>${escapeHtml(r.label)}</strong> (${escapeHtml(r.points)}): ${escapeHtml(r.summary)}</li>`)
        .join('')}</ul>${d.footer ? `<p class="caption">${escapeHtml(d.footer)}</p>` : ''}</div>`;
    case 'flow-inverse':
      return `<div class="box"><strong>Esquema de flux:</strong> ${escapeHtml(d.startLabel)} &rarr; [${escapeHtml(
        d.operationLabel,
      )}] &rarr; ${escapeHtml(d.endLabel)}${d.caption ? `<p class="caption">${escapeHtml(d.caption)}</p>` : ''}</div>`;
    case 'number-line':
      return `<div class="box"><strong>${escapeHtml(d.title)}</strong><p>Recta numèrica del ${d.min} al ${d.max} (pas ${d.step}). Marques: ${d.markers
        .map((m) => `${escapeHtml(m.label)} (${m.value})`)
        .join(' · ')}</p>${d.caption ? `<p class="caption">${escapeHtml(d.caption)}</p>` : ''}</div>`;
    case 'venn':
      return `<div class="box"><strong>${escapeHtml(d.title)}</strong><ul><li>Només ${escapeHtml(d.leftLabel)}: ${escapeHtml(d.leftOnly)}</li><li>Tots dos: ${escapeHtml(d.both)}</li><li>Només ${escapeHtml(d.rightLabel)}: ${escapeHtml(d.rightOnly)}</li>${
        d.outside ? `<li>Fora: ${escapeHtml(d.outside)}</li>` : ''
      }</ul></div>`;
    case 'tree-diagram':
      return `<div class="box"><strong>${escapeHtml(d.title)}</strong> (${escapeHtml(d.rootLabel)})<ul>${d.branches
        .map((b) => `<li><strong>${escapeHtml(b.label)}</strong>: ${b.children.map(escapeHtml).join(', ')}</li>`)
        .join('')}</ul></div>`;
    case 'balance-scale':
      return `<div class="box"><strong>${escapeHtml(d.title)}</strong><p>Plat esquerre: ${escapeHtml(
        d.leftPan,
      )} | Plat dret: ${escapeHtml(d.rightPan)}</p>${d.caption ? `<p class="caption">${escapeHtml(d.caption)}</p>` : ''}</div>`;
    case 'polya-scheme':
      return `<div class="box"><strong>${escapeHtml(d.title)}</strong><ol><li><strong>Comprendre:</strong> ${escapeHtml(
        d.understand,
      )}</li><li><strong>Planificar:</strong> ${escapeHtml(d.plan)}</li><li><strong>Executar:</strong> ${escapeHtml(
        d.execute,
      )}</li><li><strong>Comprovar:</strong> ${escapeHtml(d.verify)}</li></ol></div>`;
    case 'l-shape':
      return `<div class="box"><strong>${escapeHtml(d.label)}</strong><p>Figura en L: exterior ${d.outerW} × ${d.outerH} ${escapeHtml(
        d.unit,
      )}, retall ${d.cutW} × ${d.cutH} ${escapeHtml(d.unit)}.</p></div>`;
    case 'step-target':
      return `<div class="box"><strong>${escapeHtml(d.bigValue)}</strong> — ${escapeHtml(
        d.subLabel,
      )}<p>Opcions: ${d.options.map(escapeHtml).join(' · ')}</p></div>`;
    case 'color-items':
      return `<div class="box"><strong>${escapeHtml(d.title)}</strong><p>Elements: ${d.colors
        .map((c) => escapeHtml(c.name))
        .join(', ')}</p>${d.caption ? `<p class="caption">${escapeHtml(d.caption)}</p>` : ''}</div>`;
    case 'led-frames':
      return `<div class="box"><strong>Patró de marcs:</strong> ${d.frames
        .map((n) => `${n}×${n}`)
        .join(' → ')}${d.caption ? `<p class="caption">${escapeHtml(d.caption)}</p>` : ''}</div>`;
    case 'grid-coords':
      return `<div class="box"><strong>Coordenades:</strong> Inici (${d.startX}, ${d.startY}), desplaçament (${d.dx >= 0 ? '+' : ''}${d.dx}, ${d.dy >= 0 ? '+' : ''}${d.dy}). ${escapeHtml(
        d.caption,
      )}</div>`;
    case 'image':
      return d.src
        ? `<div class="box"><img src="${d.src}" style="max-width:100%;max-height:220px;" alt="" />${
            d.caption ? `<p class="caption">${escapeHtml(d.caption)}</p>` : ''
          }</div>`
        : '';
    default:
      return '';
  }
}

export function buildWordDocumentHtml(
  challenges: Challenge[],
  options: WorksheetOptions,
): string {
  const schoolHeader = options.schoolName?.trim()
    ? `${escapeHtml(options.schoolName.trim())} · `
    : '';
  const eventHeader = escapeHtml(options.eventLabel || 'LABORATORI DE PROBLEMES · PRIMÀRIA');
  const dateHeader = options.activityDate?.trim()
    ? ` · ${escapeHtml(options.activityDate.trim())}`
    : '';

  const studentPagesHtml = options.teacherSolutionOnly
    ? ''
    : challenges
        .map((ch, idx) => {
          const strategy = STRATEGIES.find((s) => s.id === ch.strategyId) ?? STRATEGIES[0];
          const topic = MATH_TOPICS.find((t) => t.id === ch.topicId) ?? MATH_TOPICS[0];
          const cycle = getCycleInfo(getCycleForLevel(ch.level));
          const pageBreak =
            idx < challenges.length - 1 || options.includeTeacherSolution
              ? 'page-break-after:always;'
              : '';

          return `
            <div style="${pageBreak}">
              <p class="kicker">${schoolHeader}${eventHeader}${dateHeader}</p>
              ${
                options.showHeaderFields
                  ? `<table class="meta-fields"><tr><td><strong>Nom i cognoms:</strong> __________________________</td><td><strong>Curs:</strong> ${escapeHtml(
                      ch.level,
                    )}</td><td><strong>Data:</strong> ____ / ____ / ______</td></tr></table>`
                  : ''
              }
              <h1>${challenges.length > 1 ? `${idx + 1}. ` : ''}${escapeHtml(ch.title)}</h1>
              <p class="meta">${escapeHtml(ch.level)} (${escapeHtml(cycle.shortName)}) · Estratègia ${String(
                strategy.id,
              ).padStart(2, '0')}: ${escapeHtml(strategy.name)} · ${escapeHtml(topic.shortName)}${
                options.showDifficultyBadge ? ` · Dificultat ${ch.difficulty ?? 3}/5` : ''
              }</p>

              ${
                options.studentInstructions?.trim()
                  ? `<p class="instructions">${escapeHtml(options.studentInstructions.trim())}</p>`
                  : ''
              }

              <div class="statement-box">${escapeHtml(ch.statement).replace(/\n/g, '<br/>')}</div>

              ${options.showDiagram ? buildDiagramTextSummary(ch) : ''}

              ${
                options.showManipulatives && ch.manipulatives && ch.manipulatives.length > 0
                  ? `<p class="hint"><strong>Materials suggerits:</strong> ${escapeHtml(ch.manipulatives.join(' · '))}</p>`
                  : ''
              }

              ${
                options.showGuidingQuestions && ch.startingQuestions.some((q) => q.trim())
                  ? `<div class="box"><strong>Per començar:</strong><ul>${ch.startingQuestions
                      .filter((q) => q.trim())
                      .map((q) => `<li>${escapeHtml(q)}</li>`)
                      .join('')}</ul></div>`
                  : ''
              }

              ${
                options.showHint && ch.hint?.trim()
                  ? `<p class="hint"><strong>Pista d’estratègia:</strong> ${escapeHtml(ch.hint)}</p>`
                  : ''
              }

              ${
                options.showHintLevel2 && ch.hintLevel2?.trim()
                  ? `<p class="hint"><strong>Pista 2:</strong> ${escapeHtml(ch.hintLevel2)}</p>`
                  : ''
              }

              <div class="workspace">
                <p class="workspace-title">${
                  options.showPolyaSteps
                    ? '1. Comprenem · 2. Planifiquem · 3. Fem el pla · 4. Comprovem'
                    : 'Espai de resolució, dibuix i càlculs'
                }</p>
                <p>&nbsp;</p><p>&nbsp;</p><p>&nbsp;</p><p>&nbsp;</p><p>&nbsp;</p><p>&nbsp;</p>
              </div>

              <div class="answer-box"><strong>Resposta final:</strong> ____________________________________________________________</div>

              ${
                options.showHighCeiling && ch.highCeilingExtension?.trim()
                  ? `<p class="extension"><strong>Sostre alt · Vols anar més enllà?</strong> ${escapeHtml(
                      ch.highCeilingExtension,
                    )}</p>`
                  : ''
              }

              ${
                options.showMetacognition
                  ? `<p class="meta-self"><strong>Autoavaluació:</strong> [ ] He comprovat el resultat &nbsp;&nbsp; [ ] Ho sabria explicar &nbsp;&nbsp; [ ] M’ha costat / Repte / Fàcil</p>`
                  : ''
              }
            </div>`;
        })
        .join('');

  const teacherPagesHtml =
    options.includeTeacherSolution || options.teacherSolutionOnly
      ? `
        <div>
          <p class="kicker">${schoolHeader}DOCUMENT PER AL PROFESSORAT · SOLUCIONARI MODELAT${dateHeader}</p>
          <h1>Solucions i guia docent (${challenges.length} ${challenges.length === 1 ? 'repte' : 'reptes'})</h1>
          ${challenges
            .map((ch, idx) => {
              const strategy = STRATEGIES.find((s) => s.id === ch.strategyId) ?? STRATEGIES[0];
              const steps = ch.solutionSteps.filter((s) => s.trim());
              return `
                <div class="solution-card">
                  <h2>${idx + 1}. ${escapeHtml(ch.title)} <span class="badge">(${escapeHtml(
                    ch.level,
                  )} · ${escapeHtml(strategy.name)})</span></h2>
                  ${
                    steps.length > 0
                      ? `<ol>${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>`
                      : ''
                  }
                  ${
                    ch.finalAnswer?.trim()
                      ? `<p class="final-ans"><strong>Resposta final:</strong> ${escapeHtml(ch.finalAnswer)}</p>`
                      : ''
                  }
                  ${
                    options.includeTeacherConversationGuide !== false && ch.teacherGuide
                      ? `<div class="guide">
                          ${
                            ch.teacherGuide.expectedApproaches?.length
                              ? `<p><strong>Camins possibles:</strong> ${escapeHtml(
                                  ch.teacherGuide.expectedApproaches.join(' · '),
                                )}</p>`
                              : ''
                          }
                          ${
                            ch.teacherGuide.commonErrors?.length
                              ? `<p><strong>Errors habituals:</strong> ${escapeHtml(
                                  ch.teacherGuide.commonErrors.join(' · '),
                                )}</p>`
                              : ''
                          }
                          ${
                            ch.teacherGuide.convincingPrompt
                              ? `<p><strong>Pregunta de posada en comú:</strong> ${escapeHtml(
                                  ch.teacherGuide.convincingPrompt,
                                )}</p>`
                              : ''
                          }
                        </div>`
                      : ''
                  }
                </div>`;
            })
            .join('')}
        </div>`
      : '';

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40" lang="ca">
<head>
  <meta charset="utf-8" />
  <title>Laboratori de Problemes · Primària</title>
  <style>
    @page { size: A4; margin: 1.6cm; }
    body { font-family: Calibri, Arial, sans-serif; color: #0f172a; font-size: 11pt; line-height: 1.45; }
    .kicker { font-size: 8.5pt; color: #0f766e; font-weight: bold; letter-spacing: 0.04em; text-transform: uppercase; margin: 0 0 6px; }
    h1 { font-size: 16pt; color: #0f172a; margin: 6px 0 4px; }
    h2 { font-size: 12pt; color: #0f766e; margin: 10px 0 4px; }
    .badge { font-size: 9.5pt; font-weight: normal; color: #475569; }
    .meta { font-size: 9.5pt; color: #475569; margin: 0 0 10px; }
    .meta-fields { width: 100%; border-collapse: collapse; margin-bottom: 8px; font-size: 9.5pt; }
    .meta-fields td { padding: 4px 6px; border: 1px solid #cbd5e1; }
    .instructions { font-size: 9.5pt; color: #334155; font-style: italic; margin: 0 0 8px; }
    .statement-box { border: 1.5px solid #99f6e4; background: #f0fdfa; padding: 12px 14px; font-size: 12pt; margin: 8px 0 12px; }
    .box { border: 1px solid #cbd5e1; background: #f8fafc; padding: 8px 12px; margin: 8px 0; font-size: 10pt; }
    .caption { font-size: 9pt; color: #64748b; margin: 4px 0 0; }
    .data-table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 9.5pt; }
    .data-table th, .data-table td { border: 1px solid #94a3b8; padding: 4px 8px; text-align: left; }
    .data-table th { background: #e2e8f0; }
    .hint { border-left: 3px solid #f97316; background: #fff7ed; padding: 6px 10px; margin: 8px 0; font-size: 10pt; }
    .workspace { border: 1px solid #94a3b8; padding: 10px 12px; margin: 10px 0; min-height: 140px; }
    .workspace-title { font-size: 9.5pt; font-weight: bold; color: #334155; margin: 0 0 6px; }
    .answer-box { border: 1.5px solid #0f766e; background: #f0fdfa; padding: 8px 12px; margin: 10px 0; font-size: 10.5pt; }
    .extension { border-left: 3px solid #d97706; background: #fffbeb; padding: 6px 10px; margin: 8px 0; font-size: 10pt; }
    .meta-self { font-size: 9pt; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 6px; margin-top: 10px; }
    .solution-card { border: 1px solid #cbd5e1; padding: 10px 12px; margin: 10px 0; page-break-inside: avoid; }
    .final-ans { color: #0f766e; margin: 6px 0; }
    .guide { font-size: 9.5pt; color: #334155; border-top: 1px solid #e2e8f0; margin-top: 6px; padding-top: 6px; }
  </style>
</head>
<body>
  ${studentPagesHtml}
  ${teacherPagesHtml}
</body>
</html>`;
}

export function downloadChallengesAsWord(
  challenges: Challenge[],
  options: WorksheetOptions,
  customName?: string,
): void {
  if (challenges.length === 0) return;
  const html = buildWordDocumentHtml(challenges, options);
  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword;charset=utf-8',
  });
  const slug = (customName || challenges[0]?.title || 'fitxa')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  const suffix = options.teacherSolutionOnly ? '-solucionari' : '';
  const filename =
    challenges.length > 1
      ? `laboratori-problemes-${slug || 'dossier'}-${challenges.length}-reptes${suffix}.doc`
      : `laboratori-problemes-${slug || 'repte'}${suffix}.doc`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
