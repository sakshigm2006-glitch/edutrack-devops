import { ArrowRight } from 'lucide-react';

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'indigo', onClick }) {
  const accentMap = {
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    sky: 'bg-sky-50 text-sky-600 border-sky-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100'
  };

  const Component = onClick ? 'button' : 'div';

  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-start justify-between gap-4 transition-all ${
        onClick ? 'hover:border-indigo-300 hover:shadow-md cursor-pointer group' : ''
      }`}
    >
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
        {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        {onClick && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 mt-2 group-hover:translate-x-0.5 transition-transform">
            Open <ArrowRight className="w-3 h-3" />
          </span>
        )}
      </div>
      {Icon && (
        <div className={`p-3 rounded-xl border ${accentMap[accent] || accentMap.indigo}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
    </Component>
  );
}
