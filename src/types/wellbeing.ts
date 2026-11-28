export type MetricKey =
  | 'lifeSatisfaction'
  | 'socialTrust'
  | 'happiness'
  | 'ukWorthwhile'
  | 'ukAnxiety';

export type TimePeriodKey = 'latest' | '2023' | '2022' | '2018' | '2013';

export type GeographicScope = 'all' | 'uk' | 'eu';

export type MapThemeMode = 'light' | 'dark';

export interface UrbanisationBreakdown {
  total: number | null;
  cities: number | null;
  towns: number | null;
  rural: number | null;
}

export interface SatisfactionShare {
  high: number | null;
  medium: number | null;
  low: number | null;
}

export interface OnsFourPillars {
  lifeSatisfaction: number | null;
  worthwhile: number | null;
  happiness: number | null;
  anxiety: number | null;
  veryGoodShare: number | null;
  poorShare: number | null;
}

export interface TrajectoryPoint {
  period: string;
  value: number;
}

export interface RegionWellbeingRecord {
  id: string;
  name: string;
  countryCode: string;
  countryName: string;
  isUK: boolean;
  center: [number, number];
  sourceLabel: string;
  granularityLabel: string;
  scores: Record<MetricKey, Record<TimePeriodKey, number | null>>;
  trajectory: TrajectoryPoint[];
  onsPillars: OnsFourPillars | null;
  urbanisation: UrbanisationBreakdown | null;
  satisfactionShare: SatisfactionShare | null;
  frequentHappinessPct: number | null;
}

export interface TourCameraPreset {
  center?: [number, number];
  zoom?: number;
  pitch?: number;
  bearing?: number;
  bounds?: [[number, number], [number, number]];
}

export interface TourStep {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  description: string;
  insightCallout: string;
  targetSelector: string;
  placement: 'left' | 'right';
  showTimelineBar?: boolean;
  autoPlayTimeline?: boolean;
  showcaseMetrics?: boolean;
  showcaseScopes?: boolean;
  action?: {
    metric?: MetricKey;
    period?: TimePeriodKey;
    scope?: GeographicScope;
    selectedRegionId?: string | null;
    compareRegionId?: string | null;
    extrude3d?: boolean;
    camera?: TourCameraPreset;
  };
}
