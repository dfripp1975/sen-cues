/**
 * Lazy Chart.js wrapper. The library only loads on pages that render a
 * chart. Every chart must be accompanied by an accessible data table
 * (passed as `table`) which screen readers and printouts use.
 */
import { useEffect, useRef, useState } from 'react';
import type { ChartConfiguration } from 'chart.js';

export const PALETTE = ['#0D9488', '#101E30', '#2DD4BF', '#F59E0B', '#64748B', '#16A34A', '#DC2626', '#5EEAD4', '#15273D', '#94A3B8'];

export function Chart({ config, label, height = 260, table }: { config: ChartConfiguration; label: string; height?: number; table?: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const [showTable, setShowTable] = useState(false);
  useEffect(() => {
    let chart: { destroy: () => void } | null = null;
    let cancelled = false;
    import('chart.js/auto')
      .then(({ default: ChartJS }) => {
        if (cancelled || !canvas.current) return;
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        chart = new ChartJS(canvas.current, {
          ...config,
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: reduce ? false : undefined,
            ...config.options,
            plugins: { legend: { labels: { font: { family: 'Inter Variable, Inter, sans-serif' } } }, ...config.options?.plugins },
          },
        } as ChartConfiguration);
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      chart?.destroy();
    };
  }, [config]);
  return (
    <figure>
      <div style={{ height }} className="relative">
        {failed ? <p className="text-sm text-slate">Chart unavailable — see the table below.</p> : <canvas ref={canvas} role="img" aria-label={label} />}
      </div>
      {table && (
        <div className="mt-2">
          <button type="button" className="text-xs font-medium text-turquoise-ink underline no-print" onClick={() => setShowTable((s) => !s)} aria-expanded={showTable}>
            {showTable ? 'Hide' : 'Show'} chart data as a table
          </button>
          <div className={showTable ? 'mt-2 overflow-x-auto' : 'sr-only'}>{table}</div>
        </div>
      )}
    </figure>
  );
}
