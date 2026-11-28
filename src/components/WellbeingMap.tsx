import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AttributionControl,
  Map as MapLibreMap,
  setWorkerUrl,
  type GeoJSONSource,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);
import { Moon, Pause, Play, Sun } from 'lucide-react';
import {
  METRICS,
  REGION_BY_ID,
  TIMELINE_WAVES,
  buildEnrichedGeoJson,
  getRegionRank,
  globeGraticuleGeo,
  worldLandGeo,
} from '@/src/lib/wellbeingData';
import type {
  GeographicScope,
  MapThemeMode,
  MetricKey,
  TimePeriodKey,
  TourCameraPreset,
} from '@/src/types/wellbeing';

interface WellbeingMapProps {
  metric: MetricKey;
  period: TimePeriodKey;
  onChangePeriod: (p: TimePeriodKey) => void;
  scope: GeographicScope;
  selectedRegionId: string | null;
  compareRegionId: string | null;
  onSelectRegion: (id: string) => void;
  mapTheme: MapThemeMode;
  onToggleMapTheme: () => void;
  extrude3d: boolean;
  showTimelineBar: boolean;
  isTimelinePlaying: boolean;
  onToggleTimelinePlay: () => void;
  cameraCommand: { preset: TourCameraPreset; seq: number } | null;
}

interface HoverState {
  id: string;
  x: number;
  y: number;
}

function createGlobeStyle(
  theme: MapThemeMode,
  geoJsonData: GeoJSON.FeatureCollection
): StyleSpecification {
  const isDark = theme === 'dark';

  return {
    version: 8,
    name: isDark ? 'Meridian Dark Globe' : 'Meridian Light Globe',
    projection: {
      type: 'globe',
    },
    sky: isDark
      ? {
          'sky-color': '#060a14',
          'horizon-color': '#162747',
          'fog-color': '#0b1324',
          'sky-horizon-blend': 0.55,
          'horizon-fog-blend': 0.35,
          'fog-ground-blend': 0.08,
          'atmosphere-blend': 0.72,
        }
      : {
          'sky-color': '#cbd7e6',
          'horizon-color': '#eef3f8',
          'fog-color': '#e7eef5',
          'sky-horizon-blend': 0.55,
          'horizon-fog-blend': 0.35,
          'fog-ground-blend': 0.06,
          'atmosphere-blend': 0.55,
        },
    sources: {
      graticule: {
        type: 'geojson',
        data: globeGraticuleGeo,
      },
      'world-land': {
        type: 'geojson',
        data: worldLandGeo,
      },
      regions: {
        type: 'geojson',
        data: geoJsonData,
        promoteId: 'id',
      },
    },
    layers: [
      {
        id: 'ocean-background',
        type: 'background',
        paint: {
          'background-color': isDark ? '#0a1222' : '#e7eef6',
        },
      },
      {
        id: 'graticule-lines',
        type: 'line',
        source: 'graticule',
        paint: {
          'line-color': isDark ? '#18243a' : '#d2dde9',
          'line-width': 0.6,
          'line-opacity': 0.7,
        },
      },
      {
        id: 'world-land-fill',
        type: 'fill',
        source: 'world-land',
        paint: {
          'fill-color': isDark ? '#141d2e' : '#d4dde8',
          'fill-opacity': 0.92,
        },
      },
      {
        id: 'world-land-outline',
        type: 'line',
        source: 'world-land',
        paint: {
          'line-color': isDark ? '#222f46' : '#c2cedb',
          'line-width': 0.65,
        },
      },
      {
        id: 'regions-fill',
        type: 'fill',
        source: 'regions',
        paint: {
          'fill-color': ['get', 'fillColor'],
          'fill-opacity': 0.9,
        },
      },
      {
        id: 'regions-extrusion',
        type: 'fill-extrusion',
        source: 'regions',
        layout: {
          visibility: 'none',
        },
        paint: {
          'fill-extrusion-color': ['get', 'fillColor'],
          'fill-extrusion-height': ['get', 'extrudeHeight'],
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': 0.92,
        },
      },
      {
        id: 'regions-outline',
        type: 'line',
        source: 'regions',
        paint: {
          'line-color': isDark ? '#0b1220' : '#ffffff',
          'line-width': 0.75,
          'line-opacity': 0.85,
        },
      },
      {
        id: 'regions-hover-outline',
        type: 'line',
        source: 'regions',
        filter: ['==', ['get', 'id'], ''],
        paint: {
          'line-color': isDark ? '#f8fafc' : '#0f172a',
          'line-width': 1.8,
        },
      },
      {
        id: 'regions-compare-outline',
        type: 'line',
        source: 'regions',
        filter: ['==', ['get', 'id'], ''],
        paint: {
          'line-color': isDark ? '#fbbf24' : '#b45309',
          'line-width': 2.2,
          'line-dasharray': [2, 1.5],
        },
      },
      {
        id: 'regions-selected-outline',
        type: 'line',
        source: 'regions',
        filter: ['==', ['get', 'id'], ''],
        paint: {
          'line-color': isDark ? '#38bdf8' : '#0f172a',
          'line-width': 2.4,
        },
      },
    ],
  };
}

export function WellbeingMap({
  metric,
  period,
  onChangePeriod,
  scope,
  selectedRegionId,
  compareRegionId,
  onSelectRegion,
  mapTheme,
  onToggleMapTheme,
  extrude3d,
  showTimelineBar,
  isTimelinePlaying,
  onToggleTimelinePlay,
  cameraCommand,
}: WellbeingMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const onSelectRegionRef = useRef(onSelectRegion);
  onSelectRegionRef.current = onSelectRegion;

  const [hoverInfo, setHoverInfo] = useState<HoverState | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const isDark = mapTheme === 'dark';
  const enrichedGeoJson = useMemo(
    () => buildEnrichedGeoJson(metric, period, scope, isDark),
    [metric, period, scope, isDark]
  );

  // Initialize MapLibre 3D Globe once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialStyle = createGlobeStyle(mapTheme, enrichedGeoJson);
    const map = new MapLibreMap({
      container: containerRef.current,
      style: initialStyle,
      center: [7.5, 49.5],
      zoom: 2.95,
      minZoom: 1.4,
      maxZoom: 8.5,
      pitch: 12,
      bearing: 0,
      attributionControl: false,
    });

    map.addControl(
      new AttributionControl({
        compact: true,
        customAttribution: 'Eurostat GISCO · ONS Open Geography',
      }),
      'bottom-right'
    );

    map.on('load', () => {
      setMapReady(true);
    });

    const handleMove = (e: MapLayerMouseEvent) => {
      const feat = e.features?.[0];
      if (!feat?.properties?.id) return;
      map.getCanvas().style.cursor = 'pointer';
      const id = String(feat.properties.id);
      if (map.getLayer('regions-hover-outline')) {
        map.setFilter('regions-hover-outline', ['==', ['get', 'id'], id]);
      }
      setHoverInfo({
        id,
        x: e.point.x,
        y: e.point.y,
      });
    };

    const handleLeave = () => {
      map.getCanvas().style.cursor = '';
      if (map.getLayer('regions-hover-outline')) {
        map.setFilter('regions-hover-outline', ['==', ['get', 'id'], '']);
      }
      setHoverInfo(null);
    };

    const handleClick = (e: MapLayerMouseEvent) => {
      const feat = e.features?.[0];
      if (!feat?.properties?.id) return;
      onSelectRegionRef.current(String(feat.properties.id));
    };

    map.on('mousemove', 'regions-fill', handleMove);
    map.on('mousemove', 'regions-extrusion', handleMove);
    map.on('mouseleave', 'regions-fill', handleLeave);
    map.on('mouseleave', 'regions-extrusion', handleLeave);
    map.on('click', 'regions-fill', handleClick);
    map.on('click', 'regions-extrusion', handleClick);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update theme cleanly when mapTheme toggles
  const prevThemeRef = useRef<MapThemeMode>(mapTheme);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || prevThemeRef.current === mapTheme) return;
    prevThemeRef.current = mapTheme;
    map.setStyle(createGlobeStyle(mapTheme, enrichedGeoJson));
    map.once('styledata', () => {
      if (map.getLayer('regions-selected-outline')) {
        map.setFilter('regions-selected-outline', [
          '==',
          ['get', 'id'],
          selectedRegionId ?? '',
        ]);
      }
      if (map.getLayer('regions-compare-outline')) {
        map.setFilter('regions-compare-outline', [
          '==',
          ['get', 'id'],
          compareRegionId ?? '',
        ]);
      }
      if (map.getLayer('regions-fill') && map.getLayer('regions-extrusion')) {
        map.setLayoutProperty('regions-fill', 'visibility', extrude3d ? 'none' : 'visible');
        map.setLayoutProperty('regions-extrusion', 'visibility', extrude3d ? 'visible' : 'none');
      }
    });
  }, [mapTheme, enrichedGeoJson, selectedRegionId, compareRegionId, extrude3d]);

  // Update choropleth data dynamically
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('regions') as GeoJSONSource | undefined;
    if (src) {
      src.setData(enrichedGeoJson);
    }
  }, [enrichedGeoJson, mapReady]);

  // Sync selected & compare region outline filters
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer('regions-selected-outline')) {
      map.setFilter('regions-selected-outline', [
        '==',
        ['get', 'id'],
        selectedRegionId ?? '',
      ]);
    }
    if (map.getLayer('regions-compare-outline')) {
      map.setFilter('regions-compare-outline', [
        '==',
        ['get', 'id'],
        compareRegionId ?? '',
      ]);
    }
  }, [selectedRegionId, compareRegionId, mapReady]);

  // Sync 3D extrusion visibility & pitch
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer('regions-fill') && map.getLayer('regions-extrusion')) {
      map.setLayoutProperty('regions-fill', 'visibility', extrude3d ? 'none' : 'visible');
      map.setLayoutProperty('regions-extrusion', 'visibility', extrude3d ? 'visible' : 'none');
    }
    if (extrude3d && map.getPitch() < 25) {
      map.easeTo({ pitch: 44, bearing: -14, duration: 800 });
    } else if (!extrude3d && map.getPitch() > 25) {
      map.easeTo({ pitch: 12, bearing: 0, duration: 700 });
    }
  }, [extrude3d, mapReady]);

  // Execute external globe camera flights
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !cameraCommand) return;
    const { preset } = cameraCommand;
    map.flyTo({
      center: preset.center ?? [map.getCenter().lng, map.getCenter().lat],
      zoom: preset.zoom ?? map.getZoom(),
      pitch: preset.pitch ?? (extrude3d ? 44 : 12),
      bearing: preset.bearing ?? (extrude3d ? -14 : 0),
      duration: 1050,
      essential: true,
    });
  }, [cameraCommand, mapReady, extrude3d]);

  const activeMetricDef = METRICS[metric];
  const activeWave = TIMELINE_WAVES.find((w) => w.key === period) ?? TIMELINE_WAVES[4];
  const waveIndex = Math.max(
    0,
    TIMELINE_WAVES.findIndex((w) => w.key === period)
  );
  const progressPct = (waveIndex / (TIMELINE_WAVES.length - 1)) * 100;

  const hoveredRegion = hoverInfo ? REGION_BY_ID[hoverInfo.id] : null;
  const hoveredScore = hoveredRegion ? hoveredRegion.scores[metric][period] : null;
  const hoveredRank = hoveredRegion
    ? getRegionRank(hoveredRegion.id, metric, period, scope)
    : null;

  return (
    <section
      data-tour="map-viewport"
      aria-label="Interactive 3D Globe Well-Being Map"
      className="relative flex-1 min-h-[540px] lg:min-h-0 h-full overflow-hidden bg-[#dbe4ef] dark:bg-[#060a14]"
    >
      {/* 3D WebGL Globe Canvas */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Minimalist Bottom-Left Legend + Single Theme Toggle */}
      <div
        data-tour="map-legend"
        className="absolute bottom-4 left-4 z-20 w-72 p-3.5 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm backdrop-blur-md"
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="min-w-0">
            <div className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {activeMetricDef.label} ({activeMetricDef.unit.trim()})
            </div>
            <div className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              {activeWave.displayYear} · {scope === 'uk' ? 'UK ITL-1' : scope === 'eu' ? 'EU27 NUTS-1' : 'UK & EU27'}
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMapTheme}
            aria-label={isDark ? 'Switch to Light Globe' : 'Switch to Dark Globe'}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            {isDark ? (
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1">
          {activeMetricDef.colors.map((hex, idx) => (
            <div key={hex + idx} className="flex flex-col gap-1">
              <div
                className="h-2 w-full rounded-[2px] border border-black/10 dark:border-white/10"
                style={{ backgroundColor: hex }}
              />
              <span className="text-[10px] font-mono-tabular text-slate-500 dark:text-slate-400 text-center">
                {activeMetricDef.legendLabels[idx]}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-2 mt-2 border-t border-slate-200/70 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 truncate">
          Day 28: Senses (Feeling) · ONS & Eurostat
        </div>
      </div>

      {/* Modern Timeline Scrubber (Active & Auto-Playing during Product Tour without showing a list of years) */}
      {showTimelineBar && (
        <div
          data-tour="timeline-scrubber"
          className="absolute bottom-36 sm:bottom-4 left-4 sm:left-80 right-4 lg:right-8 z-20 max-w-md mx-auto p-3.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-lg backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleTimelinePlay}
                aria-label={isTimelinePlaying ? 'Pause timeline' : 'Play timeline'}
                className="w-7 h-7 rounded-full flex items-center justify-center bg-[#0f4c81] hover:bg-[#0b3a63] dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors cursor-pointer shrink-0"
              >
                {isTimelinePlaying ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" aria-hidden="true" />
                )}
              </button>
              <div>
                <div className="font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-100 leading-none">
                  {activeWave.displayYear}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {activeWave.caption}
                </div>
              </div>
            </div>

            <span className="text-[11px] font-mono-tabular text-slate-400">
              Survey Wave {waveIndex + 1} / {TIMELINE_WAVES.length}
            </span>
          </div>

          <div className="relative flex items-center h-5">
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-[#0f4c81] dark:bg-sky-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={TIMELINE_WAVES.length - 1}
              step={1}
              value={waveIndex}
              aria-label="Timeline survey wave scrubber"
              onChange={(e) => {
                const next = TIMELINE_WAVES[Number(e.target.value)];
                if (next) onChangePeriod(next.key);
              }}
              className="absolute inset-0 w-full opacity-0 cursor-pointer"
            />
            <div
              className="pointer-events-none absolute w-3.5 h-3.5 rounded-full bg-white dark:bg-slate-900 border-2 border-[#0f4c81] dark:border-sky-400 shadow-xs transition-all duration-300"
              style={{ left: `calc(${progressPct}% - 7px)` }}
            />
          </div>
        </div>
      )}

      {/* Clean Hover Tooltip */}
      {hoveredRegion && hoverInfo && (
        <div
          role="status"
          aria-live="polite"
          style={{
            transform: `translate3d(${Math.min(hoverInfo.x + 14, 520)}px, ${Math.max(hoverInfo.y - 70, 16)}px, 0)`,
          }}
          className="absolute top-0 left-0 z-30 pointer-events-none w-60 p-3 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-md backdrop-blur-sm"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {hoveredRegion.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {hoveredRegion.countryName} · {hoveredRegion.id}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono-tabular text-sm font-semibold text-[#0f4c81] dark:text-sky-400">
                {hoveredScore !== null ? hoveredScore.toFixed(hoveredScore > 10 ? 1 : 2) : 'N/A'}
              </div>
              <div className="text-[10px] font-mono-tabular text-slate-500 dark:text-slate-400">
                {hoveredScore !== null ? activeMetricDef.unit.trim() : 'No series'}
              </div>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{hoveredRegion.isUK ? 'ONS ITL-1' : 'Eurostat NUTS-1'}</span>
            {hoveredRank && (
              <span className="font-mono-tabular font-medium text-slate-700 dark:text-slate-300">
                Rank #{hoveredRank.rank}/{hoveredRank.total}
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
