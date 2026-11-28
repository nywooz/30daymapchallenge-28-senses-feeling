import { useCallback, useEffect, useState } from 'react';
import { InsightsSidebar } from '@/src/components/InsightsSidebar';
import { MethodologyModal } from '@/src/components/MethodologyModal';
import { TopBar, type NavSection } from '@/src/components/TopBar';
import { WellbeingMap } from '@/src/components/WellbeingMap';
import { PRODUCT_TOUR_STEPS } from '@/src/data/tourSteps';
import { REGION_BY_ID, TIMELINE_WAVES } from '@/src/lib/wellbeingData';
import type {
  GeographicScope,
  MapThemeMode,
  MetricKey,
  TimePeriodKey,
  TourCameraPreset,
} from '@/src/types/wellbeing';

export default function App() {
  const [metric, setMetric] = useState<MetricKey>('lifeSatisfaction');
  const [period, setPeriod] = useState<TimePeriodKey>('latest');
  const [scope, setScope] = useState<GeographicScope>('all');
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>('UKI');
  const [compareRegionId, setCompareRegionId] = useState<string | null>(null);
  const [mapTheme, setMapTheme] = useState<MapThemeMode>('light');
  const [extrude3d, setExtrude3d] = useState<boolean>(false);
  const [cameraCommand, setCameraCommand] = useState<{
    preset: TourCameraPreset;
    seq: number;
  } | null>(null);

  const [activeNav, setActiveNav] = useState<NavSection>('choropleth');
  const [isMethodologyOpen, setIsMethodologyOpen] = useState<boolean>(false);

  // Silent automated Product Tour (no overlay walkthrough card on screen)
  const [isTourActive, setIsTourActive] = useState<boolean>(false);
  const [tourStepIndex, setTourStepIndex] = useState<number>(0);
  const [isTimelinePlaying, setIsTimelinePlaying] = useState<boolean>(false);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', mapTheme === 'dark');
  }, [mapTheme]);

  // Auto-play timeline scrubber waves smoothly during timeline phase
  useEffect(() => {
    if (!isTimelinePlaying) return;
    const timer = window.setInterval(() => {
      setPeriod((prev) => {
        const idx = TIMELINE_WAVES.findIndex((w) => w.key === prev);
        const nextIdx = (idx + 1) % TIMELINE_WAVES.length;
        return TIMELINE_WAVES[nextIdx].key;
      });
    }, 1400);
    return () => window.clearInterval(timer);
  }, [isTimelinePlaying]);

  const issueCamera = useCallback((preset: TourCameraPreset) => {
    setCameraCommand((prev) => ({
      preset,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const applyTourStep = useCallback(
    (index: number) => {
      const step = PRODUCT_TOUR_STEPS[index];
      if (!step) return;
      setTourStepIndex(index);
      setIsTimelinePlaying(Boolean(step.autoPlayTimeline));
      const act = step.action;
      if (!act) return;
      if (act.metric !== undefined) setMetric(act.metric);
      if (act.period !== undefined) setPeriod(act.period);
      if (act.scope !== undefined) setScope(act.scope);
      if (act.selectedRegionId !== undefined) setSelectedRegionId(act.selectedRegionId);
      if (act.compareRegionId !== undefined) setCompareRegionId(act.compareRegionId);
      if (act.extrude3d !== undefined) setExtrude3d(act.extrude3d);
      if (act.camera) issueCamera(act.camera);
    },
    [issueCamera]
  );

  const stopTour = useCallback(() => {
    setIsTourActive(false);
    setIsTimelinePlaying(false);
    setMetric('lifeSatisfaction');
    setPeriod('latest');
    setScope('all');
    setExtrude3d(false);
    issueCamera({ center: [7.5, 49.5], zoom: 2.95, pitch: 12, bearing: 0 });
  }, [issueCamera]);

  const startTour = useCallback(() => {
    setIsMethodologyOpen(false);
    setActiveNav('choropleth');
    setIsTourActive(true);
    applyTourStep(0);
  }, [applyTourStep]);

  const handleToggleTour = useCallback(() => {
    if (isTourActive) {
      stopTour();
    } else {
      startTour();
    }
  }, [isTourActive, startTour, stopTour]);

  // Automatically advance through the Product Tour choreography without any overlay dialog
  useEffect(() => {
    if (!isTourActive) return;
    const currentStep = PRODUCT_TOUR_STEPS[tourStepIndex];
    if (!currentStep) return;

    const timer = window.setTimeout(() => {
      if (tourStepIndex < PRODUCT_TOUR_STEPS.length - 1) {
        applyTourStep(tourStepIndex + 1);
      } else {
        setIsTourActive(false);
        setIsTimelinePlaying(false);
      }
    }, currentStep.durationMs);

    return () => window.clearTimeout(timer);
  }, [isTourActive, tourStepIndex, applyTourStep]);

  // Apply subtle spotlight ring to active UI element during tour, with zero popup card
  useEffect(() => {
    if (!isTourActive) return;
    const step = PRODUCT_TOUR_STEPS[tourStepIndex];
    if (!step) return;
    const el = document.querySelector(step.targetSelector);
    if (el) {
      el.classList.add('tour-spotlight');
    }
    return () => {
      if (el) {
        el.classList.remove('tour-spotlight');
      }
    };
  }, [isTourActive, tourStepIndex]);

  // Escape key stops the tour cleanly
  useEffect(() => {
    if (!isTourActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopTour();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTourActive, stopTour]);

  const handleSelectNav = (nav: NavSection) => {
    setActiveNav(nav);
    if (nav === 'methodology') {
      setIsMethodologyOpen(true);
    } else if (nav === 'comparison') {
      setIsMethodologyOpen(false);
      setIsTourActive(false);
      setIsTimelinePlaying(false);
      setScope('all');
      setMetric('lifeSatisfaction');
      setSelectedRegionId('UKI');
      setCompareRegionId('FR1');
      setExtrude3d(false);
      issueCamera({ center: [1.5, 50.2], zoom: 4.2, pitch: 12, bearing: 0 });
    } else {
      setIsMethodologyOpen(false);
    }
  };

  const handleSelectRegion = (id: string, flyTo = false) => {
    setSelectedRegionId(id);
    if (flyTo) {
      const reg = REGION_BY_ID[id];
      if (reg) {
        issueCamera({
          center: reg.center,
          zoom: reg.isUK ? 5.2 : 4.4,
          pitch: 14,
          bearing: 0,
        });
      }
    }
  };

  const currentTourStep = isTourActive ? PRODUCT_TOUR_STEPS[tourStepIndex] : null;
  const showTimelineBar = Boolean(currentTourStep?.showTimelineBar);

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-50 dark:bg-[#060a14] text-slate-900 dark:text-slate-100 overflow-x-hidden lg:overflow-hidden">
      <TopBar
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        onToggleTour={handleToggleTour}
        isTourActive={isTourActive}
      />

      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <WellbeingMap
          metric={metric}
          period={period}
          onChangePeriod={(p) => {
            setIsTimelinePlaying(false);
            setPeriod(p);
          }}
          scope={scope}
          selectedRegionId={selectedRegionId}
          compareRegionId={compareRegionId}
          onSelectRegion={(id) => handleSelectRegion(id, false)}
          mapTheme={mapTheme}
          onToggleMapTheme={() =>
            setMapTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
          }
          extrude3d={extrude3d}
          showTimelineBar={showTimelineBar}
          isTimelinePlaying={isTimelinePlaying}
          onToggleTimelinePlay={() => setIsTimelinePlaying((prev) => !prev)}
          cameraCommand={cameraCommand}
        />

        <InsightsSidebar
          metric={metric}
          period={period}
          scope={scope}
          mapTheme={mapTheme}
          selectedRegionId={selectedRegionId}
          compareRegionId={compareRegionId}
          onSelectRegion={handleSelectRegion}
          onChangeCompareRegion={setCompareRegionId}
        />
      </main>

      <MethodologyModal
        isOpen={isMethodologyOpen}
        onClose={() => {
          setIsMethodologyOpen(false);
          setActiveNav('choropleth');
        }}
      />
    </div>
  );
}
