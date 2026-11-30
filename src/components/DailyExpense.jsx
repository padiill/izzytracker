import { Calendar, AlertTriangle } from 'lucide-react'
import { formatRp } from '../utils/format'

function DailyExpense({ spent = 0, limit = 250000 }) {
  const remaining = Math.max(0, limit - spent)
  const rawPct = limit > 0 ? Math.round((spent / limit) * 100) : 0
  const barPct = Math.min(100, rawPct)

  const status =
    rawPct >= 100
      ? {
          label: 'Melebihi Batas',
          badge: 'text-red-400 bg-red-500/15 border border-red-500/30',
          bar: 'bg-gradient-to-r from-rose-500 to-red-600',
        }
      : rawPct >= 80
      ? {
          label: 'Waspada',
          badge: 'text-amber-400 bg-amber-500/15 border border-amber-500/30',
          bar: 'bg-gradient-to-r from-amber-400 to-orange-500',
        }
      : {
          label: 'Aman',
          badge: 'text-emerald-400 bg-emerald-500/15 border border-emerald-500/30',
          bar: 'bg-gradient-to-r from-emerald-400 to-teal-400',
        }

  return (
    <section className="mx-5 mt-4 p-4 rounded-2xl bg-gradient-to-br from-[#161e2e] to-[#121722] border border-[#253047]">
      <div className="flex items-start justify-between mb-1">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
            <Calendar size={18} />
          </div>
          <div>
            <p className="text-white text-sm font-semibold">Pengeluaran Hari Ini</p>
            <p className="text-gray-400 text-xs mt-0.5">
              Batas kuota harian: {formatRp(limit)}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-white font-bold text-base">{formatRp(spent)}</p>
          <span className={`inline-block mt-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full ${status.badge}`}>
            {status.label}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-3 mb-2">
        <div className="w-full h-2.5 bg-[#0d131f] rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${status.bar}`}
            style={{ width: `${barPct}%` }}
          ></div>
        </div>
      </div>

      <div className="flex justify-between text-xs text-gray-400">
        <span>Terpakai {rawPct}%</span>
        <span>
          {spent > limit
            ? `Lewat ${formatRp(spent - limit)}`
            : `Tersisa ${formatRp(remaining)}`}
        </span>
      </div>

      {/* Warning banner jika mendekati atau mencapai batas harian */}
      {rawPct >= 80 && (
        <div
          className={`mt-3 p-2.5 rounded-xl flex items-center gap-2 text-xs ${
            rawPct >= 100
              ? 'bg-red-500/15 border border-red-500/30 text-red-300'
              : 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
          }`}
        >
          <AlertTriangle size={15} className="shrink-0" />
          <span>
            {rawPct >= 100
              ? 'Peringatan! Pengeluaran hari ini sudah mencapai batas saldo harian yang Anda tentukan.'
              : 'Perhatian! Pengeluaran hari ini sudah mendekati batas saldo harian Anda.'}
          </span>
        </div>
      )}
    </section>
  )
}

export default DailyExpense
