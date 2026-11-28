import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowDownUp,
  Download,
  GitCompare,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  ALL_REGIONS,
  CORPORATE_HUBS,
  EU27_BENCHMARK_2025,
  METRICS,
  REGION_BY_ID,
  UK_BENCHMARK_MEAN,
  exportRegionsCsv,
  filterRegionsByScope,
  getRegionRank,
} from '@/src/lib/wellbeingData';
import type {
  GeographicScope,
  MetricKey,
  RegionWellbeingRecord,
  TimePeriodKey,
} from '@/src/types/wellbeing';

interface InsightsSidebarProps {
  metric: MetricKey;
  period: TimePeriodKey;
  scope: GeographicScope;
  selectedRegionId: string | null;
  compareRegionId: string | null;
  onSelectRegion: (id: string, flyTo?: boolean) => void;
  onChangeCompareRegion: (id: string | null) => void;
}

function AnimatedNumber({
  value,
  decimals = 2,
  prefix = '',
  suffix = '',
  fallback = '—',
}: {
  value: number | null;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  fallback?: string;
}) {
  const [display, setDisplay] = useState<number | null>(value);
  const prevRef = useRef<number | null>(value);

  useEffect(() => {
    if (value === null) {
      prevRef.current = null;
      setDisplay(null);
      return;
    }

    const startVal = prevRef.current ?? value;
    prevRef.current = value;

    if (Math.abs(startVal - value) < 0.001) {
      setDisplay(value);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(value);
      return;
    }

    const duration = 550;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(startVal + (value - startVal) * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  if (display === null) return <>{fallback}</>;
  const sign = prefix === '+' && display >= 0 ? '+' : '';
  return (
    <>
      {sign}
      {display.toFixed(decimals)}
      {suffix}
    </>
  );
}

function TrajectoryChart({
  primary,
  compare,
  activePeriod,
}: {
  primary: RegionWellbeingRecord;
  compare: RegionWellbeingRecord | null;
  activePeriod: TimePeriodKey;
}) {
  const width = 360;
  const height = 108;
  const padX = 28;
  const padY = 14;

  const allPoints = [
    ...primary.trajectory.map((p) => p.value),
    ...(compare ? compare.trajectory.map((p) => p.value) : []),
  ];
  if (allPoints.length < 2) {
    return (
      <div className="h-24 flex items-center justify-center text-xs text-slate-400">
        Insufficient longitudinal points for trajectory plot.
      </div>
    );
  }

  const minVal = Math.min(6.2, Math.floor(Math.min(...allPoints) * 5) / 5);
  const maxVal = Math.max(7.9, Math.ceil(Math.max(...allPoints) * 5) / 5);

  const toCoords = (pts: { period: string; value: number }[]) =>
    pts.map((pt, i) => {
      const x =
        padX + (i / Math.max(1, pts.length - 1)) * (width - padX * 2);
      const y =
        padY +
        (1 - (pt.value - minVal) / Math.max(0.5, maxVal - minVal)) *
          (height - padY * 2);
      return { x, y, ...pt };
    });

  const primaryCoords = toCoords(primary.trajectory);
  const compareCoords = compare ? toCoords(compare.trajectory) : [];

  const toPath = (coords: { x: number; y: number }[]) =>
    coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

  const targetYear =
    activePeriod === 'latest'
      ? primary.trajectory[primary.trajectory.length - 1]?.period
      : activePeriod;
  const activePoint =
    primaryCoords.find((c) => c.period === targetYear) ??
    primaryCoords[primaryCoords.length - 1];

  const chartKey = `traj-${primary.id}-${compare?.id ?? 'none'}`;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-28 overflow-visible"
        role="img"
        aria-label={`Life satisfaction trajectory for ${primary.name}`}
      >
        {/* Horizontal reference lines */}
        {[minVal, (minVal + maxVal) / 2, maxVal].map((v, idx) => {
          const y =
            padY +
            (1 - (v - minVal) / Math.max(0.5, maxVal - minVal)) *
              (height - padY * 2);
          return (
            <g key={idx}>
              <line
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeDasharray="2 3"
              />
              <text
                x={0}
                y={y + 3}
                className="fill-slate-400 dark:fill-slate-500 text-[9px]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {v.toFixed(1)}
              </text>
            </g>
          );
        })}

        <g key={chartKey}>
          {/* Compare Line */}
          {compareCoords.length > 1 && (
            <motion.path
              d={toPath(compareCoords)}
              fill="none"
              stroke="#d97706"
              strokeWidth="1.75"
              strokeDasharray="4 3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            />
          )}

          {/* Primary Line */}
          <motion.path
            d={toPath(primaryCoords)}
            fill="none"
            stroke="currentColor"
            className="text-[#0f4c81] dark:text-sky-400"
            strokeWidth="2.2"
            initial={{ pathLength: 0, opacity: 0.3 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Primary Data Points */}
          {primaryCoords.map((c, idx) => (
            <g key={c.period}>
              <motion.circle
                cx={c.x}
                cy={c.y}
                r="2.8"
                className="fill-[#0f4c81] dark:fill-sky-400"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  delay: 0.08 + idx * 0.04,
                  duration: 0.25,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
              <text
                x={c.x}
                y={height - 1}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 text-[9px]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {c.period.slice(-2)}
              </text>
            </g>
          ))}
        </g>

        {/* Active timeline point highlight */}
        {activePoint && (
          <motion.circle
            initial={false}
            animate={{ cx: activePoint.x, cy: activePoint.y }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            r="6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-[#0f4c81] dark:text-sky-400"
          />
        )}
      </svg>
    </div>
  );
}

function MetricBar({
  label,
  value,
  max,
  unit,
  accentClass = 'bg-[#0f4c81] dark:bg-sky-500',
}: {
  label: string;
  value: number | null;
  max: number;
  unit: string;
  accentClass?: string;
}) {
  const pct = value !== null ? Math.max(4, Math.min(100, (value / max) * 100)) : 0;
  const decimals = value !== null && value > 10 ? 1 : 2;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-600 dark:text-slate-300">{label}</span>
        <span className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
          <AnimatedNumber value={value} decimals={decimals} suffix={unit} />
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${accentClass}`}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
    </div>
  );
}

export function InsightsSidebar({
  metric,
  period,
  scope,
  selectedRegionId,
  compareRegionId,
  onSelectRegion,
  onChangeCompareRegion,
}: InsightsSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(false);

  const metricDef = METRICS[metric];
  const scopedRegions = useMemo(() => filterRegionsByScope(scope), [scope]);

  const selectedRegion =
    (selectedRegionId ? REGION_BY_ID[selectedRegionId] : null) ??
    REGION_BY_ID['UKI'] ??
    scopedRegions[0];

  const compareRegion = compareRegionId ? REGION_BY_ID[compareRegionId] ?? null : null;

  const selectedScore = selectedRegion?.scores[metric][period] ?? null;
  const selectedRank = selectedRegion
    ? getRegionRank(selectedRegion.id, metric, period, scope)
    : null;

  const baselineScore = selectedRegion?.isUK ? UK_BENCHMARK_MEAN : EU27_BENCHMARK_2025;
  const selectedLifeSat = selectedRegion?.scores.lifeSatisfaction[period] ?? null;
  const deltaVsBaseline =
    selectedLifeSat !== null ? selectedLifeSat - baselineScore : null;

  // Sorted and filtered leaderboard rows
  const leaderboard = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = scopedRegions.filter(
      (r) =>
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.countryName.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q)
    );

    return [...filtered].sort((a, b) => {
      const av = a.scores[metric][period];
      const bv = b.scores[metric][period];
      if (av === null && bv === null) return a.name.localeCompare(b.name);
      if (av === null) return 1;
      if (bv === null) return -1;
      const diff = metricDef.higherIsBetter ? bv - av : av - bv;
      return sortAsc ? -diff : diff;
    });
  }, [scopedRegions, searchQuery, metric, period, metricDef.higherIsBetter, sortAsc]);

  const handleDownloadCsv = () => {
    const csv = exportRegionsCsv(leaderboard, metric, period);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-wellbeing-${scope}-${metric}-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <MotionConfig reducedMotion="user">
      <aside
        aria-label="Comparative Insights Sidebar"
        className="w-full lg:w-[420px] xl:w-[440px] shrink-0 bg-white dark:bg-[#0d1320] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 flex flex-col lg:h-[calc(100vh-64px)] overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800"
      >
        {/* 1. Search & Quick Corporate Hub Selector */}
        <div className="p-4 space-y-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search UK ITL-1 or EU NUTS-1 region..."
              aria-label="Search UK or EU regions"
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f4c81] dark:focus:ring-sky-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {CORPORATE_HUBS.map((hub) => {
              const active = selectedRegion?.id === hub.id;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => onSelectRegion(hub.id, true)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0f4c81] text-white dark:bg-sky-600'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {hub.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Executive KPI Strip (Animated Figures) */}
        <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-3.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {metricDef.shortLabel}
            </div>
            <div className="mt-1 font-mono-tabular text-lg font-semibold text-slate-900 dark:text-slate-100">
              <AnimatedNumber
                value={selectedScore}
                decimals={selectedScore !== null && selectedScore > 10 ? 1 : 2}
                fallback="N/A"
              />
            </div>
            <div className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              {selectedRank ? `Rank #${selectedRank.rank}/${selectedRank.total}` : 'UK/EU Series'}
            </div>
          </div>

          <div className="p-3.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              vs {selectedRegion?.isUK ? 'UK Mean' : 'EU27 Mean'}
            </div>
            <div
              className={`mt-1 font-mono-tabular text-lg font-semibold transition-colors duration-200 ${
                deltaVsBaseline === null
                  ? 'text-slate-500'
                  : deltaVsBaseline >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              <AnimatedNumber value={deltaVsBaseline} decimals={2} prefix="+" />
            </div>
            <div className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              Base {baselineScore.toFixed(2)}
            </div>
          </div>

          <div className="p-3.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              High Satisfaction
            </div>
            <div className="mt-1 font-mono-tabular text-lg font-semibold text-slate-900 dark:text-slate-100">
              <AnimatedNumber
                value={selectedRegion?.satisfactionShare?.high ?? null}
                decimals={1}
                suffix="%"
              />
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {selectedRegion?.isUK ? 'ONS 7–10 / 10' : 'Eurostat High'}
            </div>
          </div>
        </div>

        {/* 3. Selected Region Deep-Dive & Compare Mode */}
        {selectedRegion && (
          <div data-tour="region-deep-dive" className="p-4 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedRegion.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="min-w-0"
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{selectedRegion.countryName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{selectedRegion.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedRegion.isUK ? 'ONS ITL-1' : 'Eurostat NUTS-1'}</span>
                  </div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                    {selectedRegion.name}
                  </h2>
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                onClick={() => onSelectRegion(selectedRegion.id, true)}
                title="Center globe camera on region"
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                aria-label="Center globe on selected region"
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Compare Region Selector */}
            <div data-tour="compare-panel" className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="compare-select"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  <GitCompare className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>Compare Hub</span>
                </label>
                {compareRegion && (
                  <button
                    type="button"
                    onClick={() => onChangeCompareRegion(null)}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <select
                id="compare-select"
                value={compareRegionId ?? ''}
                onChange={(e) =>
                  onChangeCompareRegion(e.target.value ? e.target.value : null)
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0f4c81]"
              >
                <option value="">Select second region to benchmark...</option>
                {ALL_REGIONS.filter((r) => r.id !== selectedRegion.id)
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.countryCode}) — {r.scores.lifeSatisfaction.latest?.toFixed(2) ?? 'N/A'}
                    </option>
                  ))}
              </select>
            </div>

            {/* Multi-Year Trajectory SVG */}
            <div className="pt-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
                <span>Life Satisfaction Trajectory</span>
                <span className="font-mono-tabular">
                  {selectedRegion.trajectory[0]?.period}–
                  {selectedRegion.trajectory[selectedRegion.trajectory.length - 1]?.period}
                </span>
              </div>
              <TrajectoryChart
                primary={selectedRegion}
                compare={compareRegion}
                activePeriod={period}
              />
              {compareRegion && (
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                  <span className="text-[#0f4c81] dark:text-sky-400 font-medium truncate max-w-[45%]">
                    — {selectedRegion.name}
                  </span>
                  <span className="text-amber-700 dark:text-amber-400 font-medium truncate max-w-[45%]">
                    -- {compareRegion.name}
                  </span>
                </div>
              )}
            </div>

            {/* Side-by-Side Comparison Delta Table OR Regional Pillars */}
            <AnimatePresence mode="wait">
              {compareRegion ? (
                <motion.div
                  key={`cmp-table-${selectedRegion.id}-${compareRegion.id}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="pt-2 border-t border-slate-100 dark:border-slate-800"
                >
                  <div className="text-xs font-medium text-slate-900 dark:text-slate-100 mb-2">
                    Head-to-Head Benchmark
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {[
                      {
                        label: 'Life Satisfaction',
                        a: selectedRegion.scores.lifeSatisfaction.latest,
                        b: compareRegion.scores.lifeSatisfaction.latest,
                        suffix: '',
                      },
                      {
                        label: 'Positive Affect',
                        a: selectedRegion.frequentHappinessPct,
                        b: compareRegion.frequentHappinessPct,
                        suffix: '%',
                      },
                      {
                        label: 'High Sat. Share',
                        a: selectedRegion.satisfactionShare?.high ?? null,
                        b: compareRegion.satisfactionShare?.high ?? null,
                        suffix: '%',
                      },
                    ].map((row) => {
                      const diff =
                        row.a !== null && row.b !== null ? row.a - row.b : null;
                      const dec = row.suffix ? 1 : 2;
                      return (
                        <div
                          key={row.label}
                          className="py-2 flex items-center justify-between gap-2"
                        >
                          <span className="text-slate-600 dark:text-slate-400">
                            {row.label}
                          </span>
                          <div className="flex items-center gap-3 font-mono-tabular">
                            <span className="text-slate-900 dark:text-slate-100 font-medium">
                              <AnimatedNumber value={row.a} decimals={dec} suffix={row.suffix} />
                            </span>
                            <span className="text-slate-400">vs</span>
                            <span className="text-slate-700 dark:text-slate-300">
                              <AnimatedNumber value={row.b} decimals={dec} suffix={row.suffix} />
                            </span>
                            <span
                              className={`w-14 text-right font-medium ${
                                diff === null
                                  ? 'text-slate-400'
                                  : diff >= 0
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              <AnimatedNumber value={diff} decimals={dec} prefix="+" />
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              ) : selectedRegion.onsPillars ? (
                <motion.div
                  key={`ons-${selectedRegion.id}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5"
                >
                  <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    ONS Four-Pillar Well-Being Profile (2022–23)
                  </div>
                  <MetricBar
                    label="Life Satisfaction"
                    value={selectedRegion.onsPillars.lifeSatisfaction}
                    max={10}
                    unit=" / 10"
                  />
                  <MetricBar
                    label="Worthwhile (Purpose)"
                    value={selectedRegion.onsPillars.worthwhile}
                    max={10}
                    unit=" / 10"
                  />
                  <MetricBar
                    label="Happiness Yesterday"
                    value={selectedRegion.onsPillars.happiness}
                    max={10}
                    unit=" / 10"
                  />
                  <MetricBar
                    label="Anxiety Yesterday (Lower = Calmer)"
                    value={selectedRegion.onsPillars.anxiety}
                    max={10}
                    unit=" / 10"
                    accentClass="bg-amber-600 dark:bg-amber-500"
                  />
                </motion.div>
              ) : (
                <motion.div
                  key={`eu-${selectedRegion.id}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5"
                >
                  <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    Eurostat Sensory & Urbanisation Profile
                  </div>
                  <MetricBar
                    label="Life Satisfaction (ilc_pw01)"
                    value={selectedRegion.scores.lifeSatisfaction.latest}
                    max={10}
                    unit=" / 10"
                  />
                  <MetricBar
                    label="Social Trust in Others (ilc_pw03)"
                    value={selectedRegion.scores.socialTrust.latest}
                    max={10}
                    unit=" / 10"
                  />
                  <MetricBar
                    label="Frequent Happiness (ilc_pw08)"
                    value={selectedRegion.frequentHappinessPct}
                    max={100}
                    unit="%"
                  />
                  {selectedRegion.urbanisation && (
                    <div className="pt-1.5 grid grid-cols-3 gap-2 text-center border-t border-slate-100 dark:border-slate-800">
                      <div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          Cities
                        </div>
                        <div className="font-mono-tabular text-xs font-semibold text-slate-900 dark:text-slate-100">
                          <AnimatedNumber value={selectedRegion.urbanisation.cities} decimals={1} />
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          Towns
                        </div>
                        <div className="font-mono-tabular text-xs font-semibold text-slate-900 dark:text-slate-100">
                          <AnimatedNumber value={selectedRegion.urbanisation.towns} decimals={1} />
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          Rural
                        </div>
                        <div className="font-mono-tabular text-xs font-semibold text-slate-900 dark:text-slate-100">
                          <AnimatedNumber value={selectedRegion.urbanisation.rural} decimals={1} />
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* 4. Ranked Leaderboard & CSV Export */}
        <div data-tour="leaderboard-section" className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
                Regional Index ({leaderboard.length})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Click any row to inspect & fly globe
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSortAsc((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:text-slate-900 dark:hover:text-white rounded cursor-pointer whitespace-nowrap"
              >
                <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                <span>{sortAsc ? 'Lowest' : 'Highest'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3 h-3" aria-hidden="true" />
                <span>Download CSV</span>
              </button>
            </div>
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {leaderboard.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No regions match "{searchQuery}".
                </div>
              ) : (
                leaderboard.map((reg, idx) => {
                  const val = reg.scores[metric][period];
                  const isSelected = selectedRegion?.id === reg.id;
                  const isCompare = compareRegion?.id === reg.id;
                  return (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => onSelectRegion(reg.id, true)}
                      className={`w-full px-3 h-10 flex items-center justify-between gap-2 text-left text-xs transition-colors duration-150 cursor-pointer ${
                        isSelected
                          ? 'bg-sky-50 dark:bg-sky-950/50 text-[#0f4c81] dark:text-sky-300 font-medium'
                          : isCompare
                          ? 'bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 text-[11px] font-mono-tabular text-slate-400 shrink-0">
                          {idx + 1}
                        </span>
                        <span className="truncate">{reg.name}</span>
                        <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                          {reg.countryCode}
                        </span>
                      </div>
                      <span className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100 shrink-0">
                        {val !== null ? val.toFixed(val > 10 ? 1 : 2) : '—'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </aside>
    </MotionConfig>
  );
}
