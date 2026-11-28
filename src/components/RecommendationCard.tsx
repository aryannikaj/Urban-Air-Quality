import React from 'react';
import { CheckCircle2, Clock, Info, Leaf, ShieldCheck } from 'lucide-react';
import type { ActionRecommendation } from '../types';

interface RecommendationCardProps {
  item: ActionRecommendation;
  accent: 'sky' | 'emerald' | 'amber';
}

const ACCENT_MAP = {
  sky: {
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    bar: 'bg-sky-600',
    icon: 'text-sky-600',
    impactBox: 'bg-sky-50/70 border-sky-200/80',
  },
  emerald: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bar: 'bg-emerald-600',
    icon: 'text-emerald-600',
    impactBox: 'bg-emerald-50/70 border-emerald-200/80',
  },
  amber: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    bar: 'bg-amber-500',
    icon: 'text-amber-600',
    impactBox: 'bg-amber-50/70 border-amber-200/80',
  },
};

export const RecommendationCard: React.FC<RecommendationCardProps> = ({ item, accent }) => {
  const style = ACCENT_MAP[accent];

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300 hover:shadow-sm">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}>
            <Clock className="h-3 w-3" />
            {item.timingOrLocation}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            {item.effortLevel}
          </span>
        </div>

        <h4 className="mt-3 text-base font-bold leading-snug text-slate-900">
          {item.title}
        </h4>

        <ul className="mt-3 space-y-2">
          {item.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-2 text-sm leading-relaxed text-slate-600">
              <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${style.icon}`} />
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 space-y-3 border-t border-slate-100 pt-3.5">
        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className={`h-3.5 w-3.5 ${style.icon}`} />
              Estimated Exposure Cut
            </span>
            <span>-{item.exposureReductionPct}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${style.bar}`}
              style={{ width: `${Math.min(100, Math.max(8, item.exposureReductionPct))}%` }}
            />
          </div>
        </div>

        <div className={`rounded-xl border p-3 text-xs ${style.impactBox}`}>
          <div className="flex items-center justify-between gap-2 font-semibold text-slate-800">
            <span className="inline-flex items-center gap-1">
              <Leaf className={`h-3.5 w-3.5 ${style.icon}`} />
              Direct Impact
            </span>
            <span className="text-[11px] font-medium text-slate-600">
              {item.emissionReductionLabel}
            </span>
          </div>
          <p className="mt-1 leading-relaxed text-slate-700">{item.directImpactSummary}</p>
          <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-600">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              <strong className="text-slate-700">Why it works:</strong> {item.whyItWorks}
            </span>
          </p>
        </div>
      </div>
    </article>
  );
};
