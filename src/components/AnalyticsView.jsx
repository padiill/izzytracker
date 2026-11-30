import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Sparkles, Download, AlertCircle, TrendingUp, ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { api } from '../api/client'
import { formatRp, formatShortRp, formatMonthLabel, shiftMonth, getCategoryMeta } from '../utils/format'

function DonutChart({ slices = [], centerLabel = 'TOTAL', centerValue = 'Rp 0', centerSub = '' }) {
  const radius = 56
  const circumference = 2 * Math.PI * radius
  const total = slices.reduce((s, item) => s + item.value, 0)
  let cumulative = 0

  return (
    <div className="relative w-44 h-44 mx-auto my-4 flex items-center justify-center">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#1e2738" strokeWidth="16" />
        {slices.map((slice, idx) => {
          const sliceLength = total > 0 ? (slice.value / total) * circumference : 0
          const offset = -cumulative
          cumulative += sliceLength
          return (
            <circle
              key={slice.key || idx}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={slice.color}
              strokeWidth="16"
              strokeDasharray={`${sliceLength} ${circumference}`}
              strokeDashoffset={offset}
              strokeLinecap="butt"
              className="transition-all duration-500"
            />
          )
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
        <span className="text-[10px] text-gray-400 uppercase tracking-wider">{centerLabel}</span>
        <span className="text-xl font-bold text-white">{centerValue}</span>
        <span className="text-[11px] text-emerald-400 font-medium">{centerSub}</span>
      </div>
    </div>
  )
}

function AnalyticsView({ refreshKey }) {
  const now = new Date()
  const initialMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const [period, setPeriod] = useState('monthly')
  const [month, setMonth] = useState(initialMonth)
  const [chartTab, setChartTab] = useState('all') // 'all' | 'expense' | 'income'
  const [data, setData] = useState(null)

  useEffect(() => {
    api.getAnalytics(period, month).then(setData).catch(console.error)
  }, [period, month, refreshKey])

  if (!data) {
    return <div className="px-5 py-10 text-center text-gray-500 text-sm">Memuat analitik...</div>
  }

  const maxWeekVal = Math.max(1, ...data.weeks.flatMap((w) => [w.income, w.expense]))

  // Siapkan data Donut Chart sesuai tab yang dipilih
  const totalCashflow = data.totalIncome + data.totalExpense
  let donutSlices = []
  let centerLabel = 'ARUS KAS'
  let centerValue = formatShortRp(totalCashflow)
  let centerSub = 'Masuk & Keluar'
  let listItems = []

  if (chartTab === 'all') {
    if (data.totalIncome > 0) {
      donutSlices.push({ key: 'income', value: data.totalIncome, color: '#34d399' })
    }
    if (data.totalExpense > 0) {
      donutSlices.push({ key: 'expense', value: data.totalExpense, color: '#fb7185' })
    }
    listItems = [
      {
        key: 'all-income',
        title: 'Total Pemasukan',
        badge: 'Masuk',
        isIncome: true,
        total: data.totalIncome,
        percentage: totalCashflow > 0 ? Math.round((data.totalIncome / totalCashflow) * 100) : 0,
        hex: '#34d399',
      },
      {
        key: 'all-expense',
        title: 'Total Pengeluaran',
        badge: 'Keluar',
        isIncome: false,
        total: data.totalExpense,
        percentage: totalCashflow > 0 ? Math.round((data.totalExpense / totalCashflow) * 100) : 0,
        hex: '#fb7185',
      },
      ...(data.incomeCategories || []).map((c) => ({
        key: `in-${c.category}`,
        title: c.category,
        badge: 'Masuk',
        isIncome: true,
        total: c.total,
        percentage: totalCashflow > 0 ? Math.round((c.total / totalCashflow) * 100) : 0,
        hex: '#34d399',
        category: c.category,
      })),
      ...(data.categories || []).map((c) => ({
        key: `ex-${c.category}`,
        title: c.category,
        badge: 'Keluar',
        isIncome: false,
        total: c.total,
        percentage: totalCashflow > 0 ? Math.round((c.total / totalCashflow) * 100) : 0,
        hex: getCategoryMeta(c.category).hex,
        category: c.category,
      })),
    ]
  } else if (chartTab === 'expense') {
    centerLabel = 'KELUAR'
    centerValue = formatShortRp(data.totalExpense)
    centerSub = `${data.categories.length} Kategori`
    donutSlices = data.categories.map((c) => ({
      key: c.category,
      value: c.total,
      color: getCategoryMeta(c.category).hex,
    }))
    listItems = data.categories.map((c) => ({
      key: c.category,
      title: c.category,
      badge: 'Keluar',
      isIncome: false,
      total: c.total,
      percentage: c.percentage,
      hex: getCategoryMeta(c.category).hex,
      category: c.category,
    }))
  } else {
    const incCats = data.incomeCategories || []
    centerLabel = 'MASUK'
    centerValue = formatShortRp(data.totalIncome)
    centerSub = `${incCats.length} Sumber`
    donutSlices = incCats.map((c, idx) => ({
      key: c.category,
      value: c.total,
      color: ['#34d399', '#2dd4bf', '#22d3ee', '#a3e635'][idx % 4],
    }))
    listItems = incCats.map((c, idx) => ({
      key: c.category,
      title: c.category,
      badge: 'Masuk',
      isIncome: true,
      total: c.total,
      percentage: c.percentage,
      hex: ['#34d399', '#2dd4bf', '#22d3ee', '#a3e635'][idx % 4],
      category: c.category,
    }))
  }

  return (
    <div className="px-5 pb-28 space-y-4">
      {/* Tab Periode */}
      <div className="flex bg-[#141b29] border border-[#253047] rounded-xl p-1">
        {[
          { id: 'daily', label: 'Harian' },
          { id: 'weekly', label: 'Mingguan' },
          { id: 'monthly', label: 'Bulanan' },
          { id: 'yearly', label: 'Tahunan' },
        ].map((p) => (
          <button
            key={p.id}
            onClick={() => setPeriod(p.id)}
            className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              period === p.id ? 'bg-emerald-500/20 text-emerald-400' : 'text-gray-400 hover:text-white'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Pemilih Bulan */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            className="w-8 h-8 rounded-full bg-[#161e2e] border border-[#253047] flex items-center justify-center text-gray-300 hover:text-white"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-white font-semibold text-base">{formatMonthLabel(month)}</span>
          <button
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            className="w-8 h-8 rounded-full bg-[#161e2e] border border-[#253047] flex items-center justify-center text-gray-300 hover:text-white"
          >
            <ChevronRight size={16} />
          </button>
        </div>
        <span
          className={`text-xs px-2.5 py-1 rounded-full font-medium ${
            data.savingsRate >= 0
              ? 'text-emerald-400 bg-emerald-500/15'
              : 'text-red-400 bg-red-500/15'
          }`}
        >
          {data.savingsRate >= 0 ? `${data.savingsRate}% Hemat` : 'Defisit'}
        </span>
      </div>

      {/* Ringkasan Pengeluaran & Pemasukan */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-[#161e2e] to-[#121722] border border-[#253047]">
        <p className="text-[11px] text-gray-400 uppercase tracking-wider">Total Pengeluaran</p>
        <p className="text-2xl font-bold text-white mt-1">{formatRp(data.totalExpense)}</p>

        <div className="flex gap-3 mt-4">
          <div className="flex-1 bg-[#11241c] border border-emerald-500/20 rounded-xl p-3">
            <p className="text-[11px] text-emerald-300/80">Total Pemasukan</p>
            <p className="text-emerald-400 font-bold text-sm mt-1">+{formatRp(data.totalIncome)}</p>
          </div>
          <div className="flex-1 bg-[#141926] border border-[#253047] rounded-xl p-3">
            <p className="text-[11px] text-gray-400">Sisa Kas Bersih</p>
            <p className={`font-bold text-sm mt-1 ${data.netCash >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {data.netCash >= 0 ? '+' : '-'}
              {formatRp(data.netCash)}
            </p>
          </div>
        </div>
      </div>

      {/* Alokasi Kategori & Arus Kas */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-[#161e2e] to-[#121722] border border-[#253047]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-white font-semibold text-base">Grafik Arus Kas</h3>
            <p className="text-gray-400 text-xs mt-0.5">Perbandingan masuk & keluar</p>
          </div>

          <div className="flex bg-[#0e1420] border border-[#253047] rounded-lg p-0.5 text-[11px]">
            {[
              { id: 'all', label: 'Semua' },
              { id: 'income', label: 'Masuk' },
              { id: 'expense', label: 'Keluar' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setChartTab(tab.id)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  chartTab === tab.id
                    ? tab.id === 'income'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : tab.id === 'expense'
                      ? 'bg-rose-500/20 text-rose-400'
                      : 'bg-[#232f46] text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <DonutChart
          slices={donutSlices}
          centerLabel={centerLabel}
          centerValue={centerValue}
          centerSub={centerSub}
        />

        <div className="space-y-2.5 mt-3">
          {listItems.length === 0 || (chartTab === 'all' && totalCashflow === 0) ? (
            <p className="text-center text-gray-500 text-xs py-3">Belum ada transaksi pada periode ini</p>
          ) : (
            listItems.map((item) => {
              const meta = item.category ? getCategoryMeta(item.category) : null
              const IconComp = meta ? meta.icon : item.isIncome ? ArrowDownLeft : ArrowUpRight
              const iconStyle = meta
                ? meta.color
                : item.isIncome
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-rose-500/15 text-rose-400'

              return (
                <div key={item.key} className="bg-[#111723] border border-[#222c40] rounded-xl p-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${iconStyle}`}>
                      <IconComp size={17} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-white text-sm font-medium truncate">{item.title}</p>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                            item.isIncome
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-rose-500/15 text-rose-400'
                          }`}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-gray-500 text-xs">{item.percentage}% dari total</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${item.isIncome ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {item.isIncome ? '+' : '-'}
                        {formatRp(item.total)}
                      </p>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-[#1e2738] rounded-full mt-2.5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${item.percentage}%`, backgroundColor: item.hex }}
                    ></div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Tren Komparasi Mingguan */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-[#161e2e] to-[#121722] border border-[#253047]">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-white font-semibold text-base">Tren Komparasi Mingguan</h3>
            <p className="text-gray-400 text-xs mt-0.5">Pemasukan vs Pengeluaran</p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-gray-300">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span> Masuk
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span> Keluar
            </span>
          </div>
        </div>

        <div className="flex items-end justify-around h-40 pt-6 px-2">
          {data.weeks.map((w) => {
            const inH = w.income > 0 ? Math.max(12, Math.round((w.income / maxWeekVal) * 100)) : 4
            const exH = w.expense > 0 ? Math.max(12, Math.round((w.expense / maxWeekVal) * 100)) : 4
            return (
              <div key={w.label} className="flex flex-col items-center gap-2">
                <div className="flex items-end gap-2 h-28">
                  <div className="flex flex-col items-center justify-end h-full">
                    {w.income > 0 && (
                      <span className="text-[9px] text-emerald-400 mb-1">{formatShortRp(w.income)}</span>
                    )}
                    <div
                      className="w-4 rounded-t-md bg-gradient-to-t from-emerald-500 to-teal-300 transition-all duration-500"
                      style={{ height: `${inH}%` }}
                      title={`Masuk: ${formatRp(w.income)}`}
                    ></div>
                  </div>
                  <div className="flex flex-col items-center justify-end h-full">
                    {w.expense > 0 && (
                      <span className="text-[9px] text-rose-400 mb-1">{formatShortRp(w.expense)}</span>
                    )}
                    <div
                      className="w-4 rounded-t-md bg-gradient-to-t from-rose-500 to-pink-300 transition-all duration-500"
                      style={{ height: `${exH}%` }}
                      title={`Keluar: ${formatRp(w.expense)}`}
                    ></div>
                  </div>
                </div>
                <span className="text-xs text-gray-400 font-medium">{w.label}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Kecerdasan Finansial */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-white font-semibold text-base">
          <Sparkles size={18} className="text-emerald-400" />
          <span>Kecerdasan Finansial</span>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-emerald-400 text-sm font-semibold">Insight IzzyTracker AI</span>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
              Otomatis
            </span>
          </div>
          <p className="text-gray-300 text-xs leading-relaxed">{data.insight}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#161e2e] to-[#121722] border border-[#253047]">
            <div className="flex items-center gap-1.5 text-rose-400 text-xs font-medium mb-1">
              <AlertCircle size={13} />
              <span>Pengeluaran Tertinggi</span>
            </div>
            <p className="text-white font-bold text-sm">
              {data.highestExpense ? formatRp(data.highestExpense.amount) : 'Rp 0'}
            </p>
            <p className="text-gray-500 text-[11px] mt-0.5 truncate">
              {data.highestExpense ? data.highestExpense.title : '-'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#161e2e] to-[#121722] border border-[#253047]">
            <div className="flex items-center gap-1.5 text-cyan-400 text-xs font-medium mb-1">
              <TrendingUp size={13} />
              <span>Rata-rata Harian</span>
            </div>
            <p className="text-white font-bold text-sm">{formatRp(data.dailyAverage)}</p>
            <p className="text-gray-500 text-[11px] mt-0.5">Periode aktif</p>
          </div>
        </div>

        <a
          href="/api/export/csv"
          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#161e2e] to-[#1b2436] border border-[#253047] hover:border-emerald-500/50 text-gray-200 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
        >
          <Download size={16} />
          <span>Unduh Laporan Keuangan (CSV / Excel)</span>
        </a>
      </div>
    </div>
  )
}

export default AnalyticsView
