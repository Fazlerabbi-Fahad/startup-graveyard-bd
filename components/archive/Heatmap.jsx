'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { shade } from '@/lib/heatmap.mjs';
import { label } from '@/lib/i18n';
import { useUi } from '@/lib/i18n/useUi';

// One hue (the accent), mixed into the page colour. The jump between steps 3 and 4 is where the text flips from
// ink to on-accent: every step keeps the count at 4.5:1 or better in both themes.
const MIX = { 1: 14, 2: 28, 3: 42, 4: 90, 5: 100 };
const cellStyle = (step) => ({
  backgroundColor: `color-mix(in srgb, var(--accent) ${MIX[step]}%, var(--paper))`,
  color: step >= 4 ? 'var(--on-accent)' : 'var(--ink)',
});

const ARROWS = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] };

/** Above the middle of the cell, but never past the sides of the screen. */
function tipPosition(el) {
  const box = el.getBoundingClientRect();
  const edge = 138; // half the tooltip's widest size, plus a small margin
  return { x: Math.min(Math.max(box.left + box.width / 2, edge), document.documentElement.clientWidth - edge), y: box.top };
}

/**
 * Sectors × causes, with the number of published cases in each cell. Picking a cell filters the list below.
 * @param {{ grids: { all: import('@/lib/heatmap.mjs').Grid, primary: import('@/lib/heatmap.mjs').Grid },
 *   hubPaths?: Record<string, string>, total: number, filters: object,
 *   onPick: (cell: { sector: string, cause: string } | null) => void, onPrimaryOnly: (on: boolean) => void }} props
 */
export function Heatmap({ grids, hubPaths = {}, total, filters, onPick, onPrimaryOnly }) {
  const { ui } = useUi();
  const t = ui.heatmap;
  const primaryOnly = filters.weight === 'primary';
  const { rows, columns, cells, max, caseCount } = primaryOnly ? grids.primary : grids.all;

  const gridRef = useRef(null);
  const [focused, setFocused] = useState(null); // "row:column" of the cell last focused
  const [tip, setTip] = useState(null);

  const sectorName = (s) => label(ui, 'sectors', s);
  const causeName = (c) => label(ui, 'categories', c);
  const has = (r, c) => Boolean(cells[rows[r]]?.[columns[c]]);

  // The grid is one tab stop; arrow keys move inside it.
  const selected = `${rows.indexOf(filters.sector)}:${columns.indexOf(filters.cause)}`;
  const exists = (id) => id && has(...id.split(':').map(Number));
  const tabStop = [focused, selected, `0:${columns.findIndex((_, c) => has(0, c))}`].find(exists);

  // The tooltip is placed on the screen, so it has to follow its cell when the page or the grid scrolls.
  const tipCell = tip?.el;
  useEffect(() => {
    if (!tipCell) return undefined;
    const follow = () => setTip((now) => now && { ...now, ...tipPosition(now.el) });
    const onKey = (e) => e.key === 'Escape' && setTip(null);
    window.addEventListener('scroll', follow, { capture: true, passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', follow, { capture: true });
      window.removeEventListener('keydown', onKey);
    };
  }, [tipCell]);

  const showTip = (el, sector, cause, n) =>
    setTip({ el, ...tipPosition(el), title: `${sectorName(sector)} × ${causeName(cause)}`, count: ui.caseStudyCount(n) });

  function onKeyDown(e, r, c) {
    const step = ARROWS[e.key];
    if (!step) return;
    e.preventDefault();
    let [nr, nc] = [r + step[0], c + step[1]];
    while (nr >= 0 && nc >= 0 && nr < rows.length && nc < columns.length) {
      if (has(nr, nc)) {
        gridRef.current?.querySelector(`[data-cell="${nr}:${nc}"]`)?.focus();
        return;
      }
      nr += step[0];
      nc += step[1];
    }
  }

  return (
    <section aria-labelledby="heatmap-title" className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h2 id="heatmap-title" className="text-h2">
            {t.title}
          </h2>
          <p className="mt-1 text-body text-muted">{t.intro}</p>
        </div>
        <div role="group" aria-label={t.toggleLabel} className="flex flex-wrap gap-2">
          {[false, true].map((primary) => (
            <button
              key={String(primary)}
              type="button"
              aria-pressed={primaryOnly === primary}
              title={primary ? undefined : t.allHint}
              onClick={() => onPrimaryOnly(primary)}
              className={`inline-flex min-h-11 items-center rounded-full px-4 text-small font-medium transition-colors ${
                primaryOnly === primary ? 'bg-ink text-paper' : 'bg-surface hover:text-accent'
              }`}
            >
              {primary ? t.primaryOnly : t.all}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 text-body text-muted">{t.empty}</p>
      ) : (
        // `relative` keeps the screen-reader-only text inside the scroller; without it, it widens the whole page.
        <div className="relative mt-6 overflow-x-auto pb-3">
          <table ref={gridRef} className="border-separate border-spacing-0">
            <caption className="sr-only">{t.caption}</caption>
            <thead>
              <tr>
                <td className="sticky left-0 z-20 bg-paper" />
                {columns.map((cause) => (
                  <th key={cause} scope="col" className="px-[3px] pb-2 align-bottom text-small leading-tight font-medium">
                    <span className="mx-auto block max-h-44 rotate-180 text-left [writing-mode:vertical-rl]">{causeName(cause)}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((sector, r) => (
                <tr key={sector}>
                  <th
                    scope="row"
                    className="sticky left-0 z-20 w-28 min-w-28 bg-paper pr-3 text-left text-small leading-tight font-medium sm:w-40 sm:min-w-40"
                  >
                    {hubPaths[sector] ? (
                      <Link href={hubPaths[sector]} className="link inline-flex min-h-11 min-w-11 items-center">
                        {sectorName(sector)}
                      </Link>
                    ) : (
                      sectorName(sector)
                    )}
                  </th>
                  {columns.map((cause, c) => {
                    const id = `${r}:${c}`;
                    const n = cells[sector]?.[cause]?.length ?? 0;
                    if (!n) {
                      return (
                        <td key={cause} className="p-[3px]">
                          <span className="block h-11 w-11 rounded-md bg-surface/60">
                            <span className="sr-only">0</span>
                          </span>
                        </td>
                      );
                    }
                    const on = id === selected;
                    const show = (e) => showTip(e.currentTarget, sector, cause, n);
                    return (
                      <td key={cause} className="p-[3px]">
                        <button
                          type="button"
                          data-cell={id}
                          tabIndex={id === tabStop ? 0 : -1}
                          aria-pressed={on}
                          aria-label={t.cell(sectorName(sector), causeName(cause), n)}
                          onClick={() => onPick(on ? null : { sector, cause })}
                          onKeyDown={(e) => onKeyDown(e, r, c)}
                          onFocus={(e) => {
                            setFocused(id);
                            show(e);
                          }}
                          onBlur={() => setTip(null)}
                          onMouseEnter={show}
                          onMouseLeave={() => setTip(null)}
                          style={cellStyle(shade(n, max))}
                          className={`relative block h-11 w-11 cursor-pointer rounded-md text-small font-medium tabular-nums hover:ring-2 hover:ring-muted focus-visible:z-10 ${
                            on ? 'z-10 ring-3 !ring-ink' : ''
                          }`}
                        >
                          {n}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-2 max-w-measure text-body text-muted">
        {t.note(caseCount)} {primaryOnly && caseCount < total && t.unranked(caseCount, total)}
      </p>

      {/* The same words are in each button's label, so screen readers don't need this. */}
      {tip && (
        <div
          aria-hidden="true"
          style={{ left: tip.x, top: tip.y - 10 }}
          className="pointer-events-none fixed z-50 w-max max-w-[260px] -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-3 py-2 text-center text-paper"
        >
          <p className="text-small leading-tight font-medium">{tip.title}</p>
          <p className="mt-0.5 text-tiny">{tip.count}</p>
        </div>
      )}
    </section>
  );
}
