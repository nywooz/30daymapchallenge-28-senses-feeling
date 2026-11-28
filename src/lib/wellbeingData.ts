import type { Feature, FeatureCollection, Geometry } from 'geojson';
import regionsRaw from '@/src/data/europe-regions.json';
import worldLandRaw from '@/src/data/world-land.json';
import statsRaw from '@/src/data/wellbeing-stats.json';
import type {
  GeographicScope,
  MetricKey,
  RegionWellbeingRecord,
  TimePeriodKey,
  TrajectoryPoint,
} from '@/src/types/wellbeing';

interface RawRegionProps {
  id: string;
  name: string;
  countryCode: string;
  countryName: string;
  center: [number, number];
}

const rawGeo = regionsRaw as unknown as FeatureCollection<Geometry, RawRegionProps>;
export const worldLandGeo = worldLandRaw as unknown as FeatureCollection;

export function buildGraticuleGeoJson(): FeatureCollection {
  const features: Feature[] = [];
  for (let lon = -160; lon <= 180; lon += 20) {
    const coords: [number, number][] = [];
    for (let lat = -80; lat <= 80; lat += 4) {
      coords.push([lon, lat]);
    }
    features.push({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: coords },
    });
  }
  for (let lat = -60; lat <= 80; lat += 20) {
    const coords: [number, number][] = [];
    for (let lon = -180; lon <= 180; lon += 6) {
      coords.push([lon, lat]);
    }
    features.push({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: coords },
    });
  }
  return { type: 'FeatureCollection', features };
}

export const globeGraticuleGeo = buildGraticuleGeoJson();

const stats = statsRaw as {
  eurostat: {
    lifeSatisfaction: Record<string, Record<string, number>>;
    trustInOthers: Record<string, Record<string, number>>;
    degreeOfUrbanisation2024: Record<string, Record<string, number>>;
    frequentHappiness2022: Record<string, number>;
    satisfactionShare2024: Record<string, { high: number | null; medium: number | null; low: number | null }>;
  };
  ons: {
    regional: Record<
      string,
      Record<string, Record<string, Record<string, number>>>
    >;
    ukQuarterly: Record<string, Record<string, number>>;
  };
};

export interface MetricDefinition {
  key: MetricKey;
  label: string;
  shortLabel: string;
  unit: string;
  scaleMax: number;
  higherIsBetter: boolean;
  sourceSummary: string;
  description: string;
  breaks: [number, number, number, number];
  colors: [string, string, string, string, string];
  legendLabels: [string, string, string, string, string];
}

export const METRICS: Record<MetricKey, MetricDefinition> = {
  lifeSatisfaction: {
    key: 'lifeSatisfaction',
    label: 'Life Satisfaction',
    shortLabel: 'Satisfaction',
    unit: '/ 10',
    scaleMax: 10,
    higherIsBetter: true,
    sourceSummary: 'ONS ITL-1 (UK) · Eurostat ilc_pw01 (EU27)',
    description: 'Mean overall life satisfaction on the harmonized 0–10 OECD/Eurostat cognitive evaluation scale.',
    breaks: [6.7, 7.1, 7.4, 7.65],
    colors: ['#dfc8a2', '#99c9bd', '#47a3a3', '#1d708a', '#0f4c81'],
    legendLabels: ['< 6.7', '6.7–7.1', '7.1–7.4', '7.4–7.65', '7.65+'],
  },
  socialTrust: {
    key: 'socialTrust',
    label: 'Social Trust',
    shortLabel: 'Social Trust',
    unit: '/ 10',
    scaleMax: 10,
    higherIsBetter: true,
    sourceSummary: 'Eurostat ilc_pw03 (EU27 Member States)',
    description: 'Mean interpersonal trust in others (0–10), a key indicator of social cohesion.',
    breaks: [5.2, 5.7, 6.1, 6.5],
    colors: ['#dfc8a2', '#99c9bd', '#47a3a3', '#1d708a', '#0f4c81'],
    legendLabels: ['< 5.2', '5.2–5.7', '5.7–6.1', '6.1–6.5', '6.5+'],
  },
  happiness: {
    key: 'happiness',
    label: 'Positive Affect',
    shortLabel: 'Positive Affect',
    unit: '%',
    scaleMax: 100,
    higherIsBetter: true,
    sourceSummary: 'Eurostat ilc_pw08 · ONS Good/Very Good %',
    description: 'Share of residents reporting frequent positive affect.',
    breaks: [52, 62, 68, 74],
    colors: ['#dfc8a2', '#99c9bd', '#47a3a3', '#1d708a', '#0f4c81'],
    legendLabels: ['< 52%', '52–62%', '62–68%', '68–74%', '74%+'],
  },
  ukWorthwhile: {
    key: 'ukWorthwhile',
    label: 'Sense of Purpose (UK)',
    shortLabel: 'UK Purpose',
    unit: '/ 10',
    scaleMax: 10,
    higherIsBetter: true,
    sourceSummary: 'ONS Personal Well-Being (UK ITL-1 Regions)',
    description: 'Regional mean score for feeling that things done in life are worthwhile across UK ITL-1 regions.',
    breaks: [7.62, 7.72, 7.82, 7.9],
    colors: ['#dfc8a2', '#99c9bd', '#47a3a3', '#1d708a', '#0f4c81'],
    legendLabels: ['< 7.62', '7.62–7.72', '7.72–7.82', '7.82–7.90', '7.90+'],
  },
  ukAnxiety: {
    key: 'ukAnxiety',
    label: 'Daily Anxiety (UK)',
    shortLabel: 'UK Anxiety',
    unit: '/ 10',
    scaleMax: 10,
    higherIsBetter: false,
    sourceSummary: 'ONS Personal Well-Being (UK ITL-1 · Lower = Calmer)',
    description: 'Regional mean anxiety yesterday (0–10). Lower scores indicate calmer emotional baselines.',
    breaks: [2.95, 3.12, 3.25, 3.35],
    colors: ['#1d708a', '#7ab5b3', '#e0cfa9', '#d98a3c', '#b45309'],
    legendLabels: ['< 2.95', '2.95–3.12', '3.12–3.25', '3.25–3.35', '3.35+'],
  },
};

export const TIMELINE_WAVES: {
  key: TimePeriodKey;
  displayYear: string;
  caption: string;
}[] = [
  { key: '2013', displayYear: '2013', caption: 'Pre-recovery baseline' },
  { key: '2018', displayYear: '2018', caption: 'Pre-pandemic peak' },
  { key: '2022', displayYear: '2022', caption: 'Post-pandemic shift' },
  { key: '2023', displayYear: '2023', caption: 'Inflationary rebound' },
  { key: 'latest', displayYear: '2024–25', caption: 'Latest harmonized wave' },
];

export const CORPORATE_HUBS: { id: string; label: string; city: string }[] = [
  { id: 'UKI', label: 'London', city: 'London (UK)' },
  { id: 'FR1', label: 'Paris', city: 'Île-de-France (FR)' },
  { id: 'DE2', label: 'Munich', city: 'Bayern (DE)' },
  { id: 'IE0', label: 'Dublin', city: 'Ireland (IE)' },
  { id: 'SE1', label: 'Stockholm', city: 'Östra Sverige (SE)' },
];

function getEuVal(series: Record<string, Record<string, number>>, code: string, year: string): number | null {
  const rec = series[code];
  if (!rec) return null;
  if (rec[year] !== undefined) return rec[year];
  if (year === '2025' && rec['2024'] !== undefined) return rec['2024'];
  return null;
}

function getOnsMean(nutsId: string, measure: string, fy: string): number | null {
  return stats.ons.regional[nutsId]?.[measure]?.['average-mean']?.[fy] ?? null;
}

function getOnsHappyShare(nutsId: string, fy: string): number | null {
  const m = stats.ons.regional[nutsId]?.['happiness'];
  if (!m) return null;
  const g = m['good']?.[fy];
  const vg = m['very-good']?.[fy];
  if (g === undefined || vg === undefined) return null;
  return Math.round((g + vg) * 10) / 10;
}

export const ALL_REGIONS: RegionWellbeingRecord[] = rawGeo.features.map((feat) => {
  const { id, name, countryCode, countryName, center } = feat.properties;
  const isUK = countryCode === 'UK';

  if (isUK) {
    const trajectoryYears: [string, string][] = [
      ['2013-14', '2013'],
      ['2018-19', '2018'],
      ['2020-21', '2020'],
      ['2021-22', '2022'],
      ['2022-23', '2023'],
    ];
    const trajectory: TrajectoryPoint[] = trajectoryYears
      .map(([fy, lbl]) => {
        const v = getOnsMean(id, 'life-satisfaction', fy);
        return v !== null ? { period: lbl, value: v } : null;
      })
      .filter((x): x is TrajectoryPoint => x !== null);

    const latestSat = getOnsMean(id, 'life-satisfaction', '2022-23');
    const latestWorth = getOnsMean(id, 'worthwhile', '2022-23');
    const latestHappyMean = getOnsMean(id, 'happiness', '2022-23');
    const latestAnx = getOnsMean(id, 'anxiety', '2022-23');
    const vg = stats.ons.regional[id]?.['life-satisfaction']?.['very-good']?.['2022-23'] ?? null;
    const good = stats.ons.regional[id]?.['life-satisfaction']?.['good']?.['2022-23'] ?? null;
    const poor = stats.ons.regional[id]?.['life-satisfaction']?.['poor']?.['2022-23'] ?? null;
    const highShare = vg !== null && good !== null ? Math.round((vg + good) * 10) / 10 : null;

    return {
      id,
      name,
      countryCode,
      countryName,
      isUK: true,
      center,
      sourceLabel: 'Office for National Statistics (ITL-1)',
      granularityLabel: 'ONS ITL-1 Regional',
      scores: {
        lifeSatisfaction: {
          latest: latestSat,
          '2023': getOnsMean(id, 'life-satisfaction', '2022-23'),
          '2022': getOnsMean(id, 'life-satisfaction', '2021-22'),
          '2018': getOnsMean(id, 'life-satisfaction', '2018-19'),
          '2013': getOnsMean(id, 'life-satisfaction', '2013-14'),
        },
        socialTrust: {
          latest: null,
          '2023': null,
          '2022': null,
          '2018': null,
          '2013': null,
        },
        happiness: {
          latest: getOnsHappyShare(id, '2022-23'),
          '2023': getOnsHappyShare(id, '2022-23'),
          '2022': getOnsHappyShare(id, '2021-22'),
          '2018': getOnsHappyShare(id, '2018-19'),
          '2013': getOnsHappyShare(id, '2013-14'),
        },
        ukWorthwhile: {
          latest: latestWorth,
          '2023': latestWorth,
          '2022': getOnsMean(id, 'worthwhile', '2021-22'),
          '2018': getOnsMean(id, 'worthwhile', '2018-19'),
          '2013': getOnsMean(id, 'worthwhile', '2013-14'),
        },
        ukAnxiety: {
          latest: latestAnx,
          '2023': latestAnx,
          '2022': getOnsMean(id, 'anxiety', '2021-22'),
          '2018': getOnsMean(id, 'anxiety', '2018-19'),
          '2013': getOnsMean(id, 'anxiety', '2013-14'),
        },
      },
      trajectory,
      onsPillars: {
        lifeSatisfaction: latestSat,
        worthwhile: latestWorth,
        happiness: latestHappyMean,
        anxiety: latestAnx,
        veryGoodShare: vg,
        poorShare: poor,
      },
      urbanisation: null,
      satisfactionShare: highShare !== null ? { high: highShare, medium: null, low: poor } : null,
      frequentHappinessPct: getOnsHappyShare(id, '2022-23'),
    };
  }

  const trajectoryYears = ['2013', '2018', '2021', '2022', '2023', '2024', '2025'];
  const trajectory: TrajectoryPoint[] = trajectoryYears
    .map((yr) => {
      const v = stats.eurostat.lifeSatisfaction[countryCode]?.[yr];
      return v !== undefined ? { period: yr, value: v } : null;
    })
    .filter((x): x is TrajectoryPoint => x !== null);

  const deg = stats.eurostat.degreeOfUrbanisation2024[countryCode];
  const share = stats.eurostat.satisfactionShare2024[countryCode];
  const happyPct = stats.eurostat.frequentHappiness2022[countryCode] ?? null;

  return {
    id,
    name,
    countryCode,
    countryName,
    isUK: false,
    center,
    sourceLabel: 'Eurostat Quality of Life (EU-SILC)',
    granularityLabel: 'Eurostat NUTS-1 · National Baseline',
    scores: {
      lifeSatisfaction: {
        latest: getEuVal(stats.eurostat.lifeSatisfaction, countryCode, '2025'),
        '2023': getEuVal(stats.eurostat.lifeSatisfaction, countryCode, '2023'),
        '2022': getEuVal(stats.eurostat.lifeSatisfaction, countryCode, '2022'),
        '2018': getEuVal(stats.eurostat.lifeSatisfaction, countryCode, '2018'),
        '2013': getEuVal(stats.eurostat.lifeSatisfaction, countryCode, '2013'),
      },
      socialTrust: {
        latest: getEuVal(stats.eurostat.trustInOthers, countryCode, '2025'),
        '2023': getEuVal(stats.eurostat.trustInOthers, countryCode, '2023'),
        '2022': getEuVal(stats.eurostat.trustInOthers, countryCode, '2022'),
        '2018': getEuVal(stats.eurostat.trustInOthers, countryCode, '2018'),
        '2013': getEuVal(stats.eurostat.trustInOthers, countryCode, '2013'),
      },
      happiness: {
        latest: happyPct,
        '2023': happyPct,
        '2022': happyPct,
        '2018': null,
        '2013': null,
      },
      ukWorthwhile: { latest: null, '2023': null, '2022': null, '2018': null, '2013': null },
      ukAnxiety: { latest: null, '2023': null, '2022': null, '2018': null, '2013': null },
    },
    trajectory,
    onsPillars: null,
    urbanisation: deg
      ? {
          total: deg.TOTAL ?? null,
          cities: deg.DEG1 ?? null,
          towns: deg.DEG2 ?? null,
          rural: deg.DEG3 ?? null,
        }
      : null,
    satisfactionShare: share ?? null,
    frequentHappinessPct: happyPct,
  };
});

export const REGION_BY_ID: Record<string, RegionWellbeingRecord> = Object.fromEntries(
  ALL_REGIONS.map((r) => [r.id, r])
);

export const EU27_BENCHMARK_2025 = stats.eurostat.lifeSatisfaction['EU27_2020']?.['2025'] ?? 7.2;
export const UK_BENCHMARK_MEAN = getOnsMean('UK', 'life-satisfaction', '2022-23') ?? 7.45;

export function getChoroplethColor(value: number | null, metric: MetricKey, dark: boolean): string {
  if (value === null || value === undefined) {
    return dark ? '#1b2436' : '#d5dde7';
  }
  const def = METRICS[metric];
  const [b1, b2, b3, b4] = def.breaks;
  if (value < b1) return def.colors[0];
  if (value < b2) return def.colors[1];
  if (value < b3) return def.colors[2];
  if (value < b4) return def.colors[3];
  return def.colors[4];
}

export function buildEnrichedGeoJson(
  metric: MetricKey,
  period: TimePeriodKey,
  scope: GeographicScope,
  dark: boolean
): FeatureCollection {
  const features: Feature[] = rawGeo.features
    .filter((f) => {
      if (scope === 'uk') return f.properties.countryCode === 'UK';
      if (scope === 'eu') return f.properties.countryCode !== 'UK';
      return true;
    })
    .map((f) => {
      const rec = REGION_BY_ID[f.properties.id];
      const val = rec?.scores[metric]?.[period] ?? null;
      const color = getChoroplethColor(val, metric, dark);
      const def = METRICS[metric];
      let extrudeHeight = 2000;
      if (val !== null) {
        const norm = Math.max(0.08, Math.min(1, val / def.scaleMax));
        extrudeHeight = Math.round(norm * 220000);
      }
      return {
        type: 'Feature',
        id: f.properties.id,
        properties: {
          ...f.properties,
          isUK: f.properties.countryCode === 'UK',
          score: val,
          fillColor: color,
          extrudeHeight,
        },
        geometry: f.geometry,
      };
    });

  return {
    type: 'FeatureCollection',
    features,
  };
}

export function filterRegionsByScope(scope: GeographicScope): RegionWellbeingRecord[] {
  if (scope === 'uk') return ALL_REGIONS.filter((r) => r.isUK);
  if (scope === 'eu') return ALL_REGIONS.filter((r) => !r.isUK);
  return ALL_REGIONS;
}

export function getRegionRank(
  regionId: string,
  metric: MetricKey,
  period: TimePeriodKey,
  scope: GeographicScope
): { rank: number; total: number } | null {
  const def = METRICS[metric];
  const pool = filterRegionsByScope(scope)
    .map((r) => ({ id: r.id, v: r.scores[metric][period] }))
    .filter((x): x is { id: string; v: number } => x.v !== null);

  pool.sort((a, b) => (def.higherIsBetter ? b.v - a.v : a.v - b.v));
  const idx = pool.findIndex((x) => x.id === regionId);
  if (idx === -1) return null;
  return { rank: idx + 1, total: pool.length };
}

export function exportRegionsCsv(
  regions: RegionWellbeingRecord[],
  metric: MetricKey,
  period: TimePeriodKey
): string {
  const headers = [
    'NUTS_ITL_ID',
    'Region_Name',
    'Country_Code',
    'Country_Name',
    'Source',
    `Selected_${metric}_${period}`,
    'Life_Satisfaction_Latest',
    'Social_Trust_Latest',
    'Positive_Affect_Pct',
    'UK_Worthwhile',
    'UK_Anxiety',
  ];
  const rows = regions.map((r) => [
    r.id,
    `"${r.name.replace(/"/g, '""')}"`,
    r.countryCode,
    `"${r.countryName.replace(/"/g, '""')}"`,
    `"${r.granularityLabel}"`,
    r.scores[metric][period] ?? '',
    r.scores.lifeSatisfaction.latest ?? '',
    r.scores.socialTrust.latest ?? '',
    r.scores.happiness.latest ?? '',
    r.scores.ukWorthwhile.latest ?? '',
    r.scores.ukAnxiety.latest ?? '',
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
