import html2canvas from 'html2canvas-pro';
import {jsPDF} from 'jspdf';
import {MATH_TOPICS, STRATEGIES} from '../data/gimcamaticaData';
import type {Challenge} from '../types/gimcamatica';

export interface QuickAnswerKeyRow {
  number: number;
  code: string;
  title: string;
  strategyLabel: string;
  topicLabel: string;
  level: string;
  difficultyLabel: string;
  finalAnswer: string;
}

export interface QuickAnswerKeyOptions {
  challenges: Challenge[];
  eventLabel?: string;
  schoolName?: string;
  schoolLogoDataUrl?: string;
  activityDate?: string;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}

export function buildPdfFilename(challenges: {title: string}[], isBatch: boolean): string {
  const today = new Date().toISOString().slice(0, 10);
  if (!isBatch && challenges.length === 1) {
    const slug = challenges[0].title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    return `laboratori-problemes-${slug || 'fitxa'}-${today}.pdf`;
  }
  return `laboratori-problemes-dossier-${challenges.length}-reptes-${today}.pdf`;
}

export function buildQuickAnswerKeyRows(challenges: Challenge[]): QuickAnswerKeyRow[] {
  return challenges.map((ch, idx) => {
    const strategy = STRATEGIES.find((s) => s.id === ch.strategyId) ?? STRATEGIES[0];
    const topic = MATH_TOPICS.find((t) => t.id === ch.topicId) ?? MATH_TOPICS[0];
    const diffValue = ch.difficulty ?? 3;
    return {
      number: idx + 1,
      code: ch.code || `REPTE ${String(idx + 1).padStart(2, '0')}`,
      title: ch.title,
      strategyLabel: `${String(strategy.id).padStart(2, '0')}. ${strategy.name}`,
      topicLabel: topic.shortName,
      level: ch.level,
      difficultyLabel: `${diffValue}/5`,
      finalAnswer: (ch.finalAnswer || '').trim() || 'Resposta oberta / procedimental',
    };
  });
}

function createEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function buildQuickAnswerKeyPageElement(
  rowsChunk: QuickAnswerKeyRow[],
  totalChallenges: number,
  pageIndex: number,
  totalKeyPages: number,
  options: QuickAnswerKeyOptions,
): HTMLElement {
  const sheet = createEl(
    'article',
    'a4-sheet-auto mx-auto flex flex-col justify-between p-[10mm] bg-white text-slate-900',
  );

  const main = createEl('div', 'space-y-4');

  const header = createEl('header', 'flex items-start gap-3 border-b-2 border-teal-700 pb-3');
  if (options.schoolLogoDataUrl?.trim()) {
    const logoImg = document.createElement('img');
    logoImg.src = options.schoolLogoDataUrl;
    logoImg.alt = options.schoolName?.trim() || 'Logo del centre';
    logoImg.className = 'h-10 max-w-[30mm] shrink-0 object-contain';
    header.appendChild(logoImg);
  }
  const headerText = createEl('div', 'min-w-0 flex-1 space-y-1');
  const metaParts = [
    'ÚS DOCENT · TAULA DE SOLUCIONS RÀPIDA',
    options.eventLabel?.trim() || 'LABORATORI DE PROBLEMES · PRIMÀRIA',
  ];
  if (options.schoolName?.trim()) metaParts.push(options.schoolName.trim());
  if (options.activityDate?.trim()) metaParts.push(options.activityDate.trim());

  const eyebrow = createEl(
    'div',
    'text-[10.5px] font-bold tracking-wide text-teal-800',
    metaParts.join(' · '),
  );

  const titleRow = createEl('div', 'flex items-baseline justify-between gap-4');
  const title = createEl(
    'h2',
    'font-display text-xl font-bold text-slate-900',
    `Clau de respostes (${totalChallenges} ${totalChallenges === 1 ? 'repte' : 'reptes'})`,
  );
  const pageTag = createEl(
    'span',
    'font-mono text-[11px] font-semibold text-slate-500 tabular-nums shrink-0',
    totalKeyPages > 1 ? `Clau ${pageIndex + 1}/${totalKeyPages}` : 'Clau ràpida',
  );
  titleRow.append(title, pageTag);

  const subtitle = createEl(
    'p',
    'text-xs text-slate-600',
    'Resum ràpid per al professorat amb la resposta final esperada, l’estratègia heurística i el contingut curricular de cada repte.',
  );

  headerText.append(eyebrow, titleRow, subtitle);
  header.appendChild(headerText);
  main.appendChild(header);

  const tableWrap = createEl(
    'div',
    'overflow-hidden rounded-xl border border-slate-300 bg-white',
  );
  const table = createEl('table', 'w-full border-collapse text-left');
  const thead = createEl('thead', 'bg-slate-900 text-white');
  const headRow = createEl('tr');

  const columns: {label: string; cls: string}[] = [
    {label: '#', cls: 'w-9 px-2.5 py-2 text-center font-mono text-[10.5px] font-bold'},
    {label: 'Repte i curs', cls: 'w-[34%] px-3 py-2 text-[11px] font-bold'},
    {label: 'Estratègia i contingut', cls: 'w-[28%] px-3 py-2 text-[11px] font-bold'},
    {label: 'Resposta final (Clau)', cls: 'px-3 py-2 text-[11px] font-bold'},
  ];

  for (const col of columns) {
    headRow.appendChild(createEl('th', col.cls, col.label));
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = createEl('tbody', 'divide-y divide-slate-200');
  rowsChunk.forEach((row, idx) => {
    const tr = createEl('tr', idx % 2 === 1 ? 'bg-slate-50/75' : 'bg-white');

    const numTd = createEl(
      'td',
      'px-2.5 py-2.5 text-center align-top font-mono text-xs font-bold text-slate-600 tabular-nums',
      String(row.number),
    );

    const titleTd = createEl('td', 'px-3 py-2.5 align-top');
    const titleText = createEl(
      'div',
      'text-xs font-bold leading-snug text-slate-900',
      row.title,
    );
    const metaText = createEl(
      'div',
      'mt-0.5 font-mono text-[10px] text-slate-500 tabular-nums',
      `${row.level} · Dif. ${row.difficultyLabel}`,
    );
    titleTd.append(titleText, metaText);

    const stratTd = createEl('td', 'px-3 py-2.5 align-top');
    const stratText = createEl(
      'div',
      'text-[11px] font-semibold leading-snug text-teal-900',
      row.strategyLabel,
    );
    const topicText = createEl(
      'div',
      'mt-0.5 text-[10.5px] text-slate-600',
      row.topicLabel,
    );
    stratTd.append(stratText, topicText);

    const ansTd = createEl('td', 'px-3 py-2.5 align-top');
    const ansBox = createEl(
      'div',
      'rounded-md border border-teal-200 bg-teal-50/60 px-2.5 py-1.5 font-mono text-[11.5px] font-bold leading-snug text-slate-900',
      row.finalAnswer,
    );
    ansTd.appendChild(ansBox);

    tr.append(numTd, titleTd, stratTd, ansTd);
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  tableWrap.appendChild(table);
  main.appendChild(tableWrap);
  sheet.appendChild(main);

  const footer = createEl(
    'footer',
    'mt-4 flex items-center justify-between border-t border-slate-200 pt-2 text-[10px] text-slate-500',
  );
  footer.append(
    createEl('span', undefined, 'Laboratori de Problemes · Primària — Document de correcció docent'),
    createEl(
      'span',
      'font-mono tabular-nums',
      `Generat automàticament · ${new Date().toLocaleDateString('ca-ES')}`,
    ),
  );
  sheet.appendChild(footer);

  return sheet;
}

async function appendSheetElementToPdf(
  pdf: jsPDF,
  sheetEl: HTMLElement,
  startingPages: number,
): Promise<number> {
  const pageWidthMm = 210;
  const pageHeightMm = 297;
  let totalPdfPages = startingPages;

  const captureWidth = sheetEl.offsetWidth;
  const captureHeight = Math.max(sheetEl.offsetHeight, sheetEl.scrollHeight);

  const canvas = await html2canvas(sheetEl, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
    width: captureWidth,
    height: captureHeight,
    windowWidth: captureWidth,
    windowHeight: captureHeight,
  });

  const imgData = canvas.toDataURL('image/png');
  const renderedHeightMm = (canvas.height * pageWidthMm) / canvas.width;
  const isFixedA4 = sheetEl.classList.contains('a4-sheet');

  if ((isFixedA4 && renderedHeightMm <= pageHeightMm + 3) || renderedHeightMm <= pageHeightMm + 2) {
    if (totalPdfPages > 0) {
      pdf.addPage();
    }
    const drawHeight = isFixedA4 ? pageHeightMm : Math.min(pageHeightMm, renderedHeightMm);
    pdf.addImage(imgData, 'PNG', 0, 0, pageWidthMm, drawHeight, undefined, 'FAST');
    totalPdfPages += 1;
  } else {
    let heightLeft = renderedHeightMm;
    let yOffset = 0;
    while (heightLeft > 2) {
      if (totalPdfPages > 0) {
        pdf.addPage();
      }
      pdf.addImage(
        imgData,
        'PNG',
        0,
        yOffset,
        pageWidthMm,
        renderedHeightMm,
        undefined,
        'FAST',
      );
      totalPdfPages += 1;
      heightLeft -= pageHeightMm;
      yOffset -= pageHeightMm;
    }
  }

  return totalPdfPages;
}

export async function appendQuickAnswerKeyToPdf(
  pdf: jsPDF,
  startingPages: number,
  options: QuickAnswerKeyOptions,
): Promise<number> {
  if (!options.challenges || options.challenges.length === 0) {
    return startingPages;
  }

  const rows = buildQuickAnswerKeyRows(options.challenges);
  const ROWS_PER_PAGE = 13;
  const chunks: QuickAnswerKeyRow[][] = [];
  for (let i = 0; i < rows.length; i += ROWS_PER_PAGE) {
    chunks.push(rows.slice(i, i + ROWS_PER_PAGE));
  }

  const tempHost = createEl(
    'div',
    'pdf-export-root fixed -left-[12000px] top-0 z-[-1] bg-white pointer-events-none',
  );
  tempHost.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tempHost);

  try {
    const keyElements = chunks.map((chunk, idx) => {
      const el = buildQuickAnswerKeyPageElement(
        chunk,
        rows.length,
        idx,
        chunks.length,
        options,
      );
      tempHost.appendChild(el);
      return el;
    });

    await nextFrame();

    let pageCount = startingPages;
    for (const el of keyElements) {
      pageCount = await appendSheetElementToPdf(pdf, el, pageCount);
    }
    return pageCount;
  } finally {
    tempHost.remove();
  }
}

export async function exportWorksheetContainerToPdf(
  container: HTMLElement,
  filename: string,
  quickAnswerKey?: QuickAnswerKeyOptions,
): Promise<number> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }
  await nextFrame();

  const sheetElements = Array.from(
    container.querySelectorAll<HTMLElement>('.a4-sheet, .a4-sheet-auto'),
  );

  if (sheetElements.length === 0) {
    throw new Error('No s’ha trobat cap làmina A4 per exportar.');
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  let totalPdfPages = 0;
  for (const sheetEl of sheetElements) {
    totalPdfPages = await appendSheetElementToPdf(pdf, sheetEl, totalPdfPages);
  }

  if (quickAnswerKey && quickAnswerKey.challenges.length > 0) {
    totalPdfPages = await appendQuickAnswerKeyToPdf(pdf, totalPdfPages, quickAnswerKey);
  }

  pdf.save(filename);
  return totalPdfPages;
}
