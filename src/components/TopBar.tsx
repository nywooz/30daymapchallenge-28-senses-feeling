import { Play, Square } from 'lucide-react';

export type NavSection = 'choropleth' | 'comparison' | 'methodology';

interface TopBarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  onToggleTour: () => void;
  isTourActive: boolean;
}

export function TopBar({
  activeNav,
  onSelectNav,
  onToggleTour,
  isTourActive,
}: TopBarProps) {
  const navItems: { key: NavSection; label: string }[] = [
    { key: 'choropleth', label: 'Globe Atlas' },
    { key: 'comparison', label: 'Hub Comparison' },
    { key: 'methodology', label: 'Methodology' },
  ];

  return (
    <header className="h-16 px-4 lg:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] flex items-center justify-between gap-4 lg:gap-8 shrink-0 z-30">
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onSelectNav('choropleth');
        }}
        className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0f4c81] rounded-sm"
      >
        Meridian Well-Being Atlas
      </a>

      <nav
        aria-label="Primary Navigation"
        className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400"
      >
        {navItems.map((item) => {
          const isActive = activeNav === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectNav(item.key)}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0f4c81] ${
                isActive
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#0f4c81] dark:bg-sky-400"
                />
              )}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleTour}
          data-tour="tour-launch-btn"
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold tracking-wide rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f4c81] ${
            isTourActive
              ? 'bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900'
              : 'bg-[#0f4c81] hover:bg-[#0b3a63] text-white dark:bg-sky-600 dark:hover:bg-sky-500'
          }`}
        >
          {isTourActive ? (
            <Square className="w-3 h-3 fill-current" aria-hidden="true" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          )}
          <span>{isTourActive ? 'Stop Tour' : 'Product Tour'}</span>
        </button>
      </div>
    </header>
  );
}
