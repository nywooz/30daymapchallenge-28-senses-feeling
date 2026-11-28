import { X } from 'lucide-react';

interface MethodologyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MethodologyModal({ isOpen, onClose }: MethodologyModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-heading"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Statistical Harmonization · Official Datasets
            </div>
            <h2
              id="modal-heading"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5"
            >
              ONS & Eurostat Well-Being Methodology
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              United Kingdom · Office for National Statistics (ONS)
            </div>
            <p>
              Regional figures for all 12 UK ITL-1 regions (North East through Northern Ireland) come directly from the ONS Annual Population Survey Personal Well-Being estimates (2013–14 through 2022–23), covering Life Satisfaction, Worthwhile, Happiness, and Anxiety on the 0–10 scale.
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              European Union · Eurostat Quality of Life (EU-SILC)
            </div>
            <p>
              EU27 values draw from official Eurostat tables{' '}
              <span className="font-mono-tabular">ilc_pw01</span> (Life Satisfaction 2013–2025),{' '}
              <span className="font-mono-tabular">ilc_pw03</span> (Trust in Others),{' '}
              <span className="font-mono-tabular">ilc_pw02</span> (Urbanisation: Cities vs Towns vs Rural),{' '}
              <span className="font-mono-tabular">ilc_pw05</span> (High/Low Share), and{' '}
              <span className="font-mono-tabular">ilc_pw08</span> (Frequent Happiness), projected onto official GISCO NUTS-1 geometries.
            </p>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Boundary polygons exclude outermost non-continental territories (Canaries, Azores, Madeira, French Overseas Departments) to preserve a clean European corporate viewport.
          </p>
        </div>
      </div>
    </div>
  );
}
