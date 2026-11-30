import { useState } from 'react'
import { Wallet, Eye, EyeOff, TrendingUp, TrendingDown } from 'lucide-react'
import AnimatedNumber from './AnimatedNumber'

function BalanceCard({ totalBalance = 0, monthlyIncome = 0, monthlyExpense = 0 }) {
  const [hidden, setHidden] = useState(false)

  return (
    <section className="mx-5 p-5 rounded-2xl relative overflow-hidden bg-gradient-to-br from-[#172236] via-[#141a2a] to-[#1a162b] border border-[#29354d] shadow-xl shadow-black/30 animate-fade-up">
      {/* Cahaya dekoratif halus di belakang kartu */}
      <div className="pointer-events-none absolute -top-12 -right-10 w-36 h-36 rounded-full bg-emerald-500/10 blur-2xl"></div>
      <div className="pointer-events-none absolute -bottom-12 -left-10 w-36 h-36 rounded-full bg-indigo-500/10 blur-2xl"></div>

      {/* Baris atas: label + ikon mata */}
      <div className="relative flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-gray-300 text-sm">
          <div className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
            <Wallet size={14} />
          </div>
          <span>Total Saldo Bersih</span>
        </div>
        <button
          onClick={() => setHidden((v) => !v)}
          className="text-gray-400 hover:text-white transition-all active:scale-90 p-1.5 rounded-lg bg-[#232b3e]/80 border border-[#313c54]"
          title={hidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
        >
          {hidden ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>

      {/* Angka saldo utama dengan animasi hitung */}
      <h2 className="relative text-3xl font-bold text-white mb-5 tracking-tight">
        <AnimatedNumber value={totalBalance} hidden={hidden} />
      </h2>

      {/* Pemasukan & Pengeluaran */}
      <div className="relative flex gap-3">
        <div className="flex-1 bg-[#11241c]/90 border border-emerald-500/20 rounded-xl p-3 transition-transform hover:scale-[1.01]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-gray-300 text-xs">Pemasukan</span>
            <div className="flex items-center gap-0.5 text-emerald-400 text-[10px] bg-emerald-500/15 px-1.5 py-0.5 rounded-full">
              <TrendingUp size={10} />
              <span>Bulan ini</span>
            </div>
          </div>
          <p className="text-emerald-400 font-bold text-base">
            <AnimatedNumber value={monthlyIncome} hidden={hidden} hiddenText="Rp ••••••" />
          </p>
        </div>

        <div className="flex-1 bg-[#261219]/90 border border-rose-500/20 rounded-xl p-3 transition-transform hover:scale-[1.01]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-gray-300 text-xs">Pengeluaran</span>
            <div className="flex items-center gap-0.5 text-rose-400 text-[10px] bg-rose-500/15 px-1.5 py-0.5 rounded-full">
              <TrendingDown size={10} />
              <span>Bulan ini</span>
            </div>
          </div>
          <p className="text-rose-400 font-bold text-base">
            <AnimatedNumber value={monthlyExpense} hidden={hidden} hiddenText="Rp ••••••" />
          </p>
        </div>
      </div>
    </section>
  )
}

export default BalanceCard
