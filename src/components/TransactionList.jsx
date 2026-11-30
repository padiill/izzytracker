import { useState, useEffect } from 'react'
import { ChevronRight, Trash2, Search, X, Lightbulb } from 'lucide-react'
import { getCategoryMeta, formatRp, formatTxDate } from '../utils/format'
import { api } from '../api/client'

function TransactionRow({ tx, onDelete }) {
  const meta = getCategoryMeta(tx.category)
  const IconComp = meta.icon
  const isIncome = tx.type === 'income'
  const isTransfer = tx.type === 'transfer'

  return (
    <div className="flex items-center gap-3 bg-gradient-to-r from-[#161e2e] to-[#131824] border border-[#253047] hover:border-emerald-500/30 transition-all rounded-xl p-3.5 group">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.color}`}>
        <IconComp size={20} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-medium truncate">{tx.title}</p>
        <p className="text-gray-500 text-xs mt-0.5 truncate">
          {tx.category} •{' '}
          {isTransfer
            ? `${tx.wallet_name} → ${tx.to_wallet_name || 'Dompet'}`
            : tx.wallet_name}
        </p>
      </div>

      <div className="text-right shrink-0">
        <p
          className={`text-sm font-bold ${
            isIncome ? 'text-emerald-400' : isTransfer ? 'text-blue-400' : 'text-red-400'
          }`}
        >
          {isIncome ? '+' : isTransfer ? '⇄ ' : '-'}
          {formatRp(tx.amount)}
        </p>
        <p className="text-gray-500 text-xs mt-0.5">{formatTxDate(tx.date)}</p>
      </div>

      {onDelete && (
        <button
          onClick={() => onDelete(tx.id)}
          className="text-gray-600 hover:text-red-400 transition-colors p-1 shrink-0"
          title="Hapus transaksi"
        >
          <Trash2 size={15} />
        </button>
      )}
    </div>
  )
}

function TransactionList({ transactions = [], aiInsight = '', onDelete }) {
  const [showAll, setShowAll] = useState(false)
  const [allTx, setAllTx] = useState([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')

  useEffect(() => {
    if (!showAll) return
    api.getTransactions({ type: typeFilter, search }).then(setAllTx).catch(console.error)
  }, [showAll, typeFilter, search, transactions])

  return (
    <section className="mx-5 mt-6 pb-28">
      <div className="flex items-start justify-between mb-1">
        <div>
          <h3 className="text-white font-semibold text-base">Transaksi Terbaru</h3>
          <p className="text-gray-500 text-xs mt-0.5">Aktivitas keuangan terupdate</p>
        </div>
        <button
          onClick={() => setShowAll(true)}
          className="flex items-center gap-1 text-emerald-400 text-sm font-medium hover:underline"
        >
          Lihat Semua <ChevronRight size={16} />
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-2.5">
        {transactions.length === 0 ? (
          <div className="text-center py-8 bg-[#1a1b23] border border-[#2a2b35] rounded-xl text-gray-500 text-sm">
            Belum ada transaksi. Tekan tombol <span className="text-emerald-400 font-semibold">+ Catat</span> untuk memulai!
          </div>
        ) : (
          transactions.map((tx) => <TransactionRow key={tx.id} tx={tx} onDelete={onDelete} />)
        )}
      </div>

      {/* Rekomendasi AI dinamis */}
      {aiInsight && (
        <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Lightbulb size={14} />
            </div>
            <span className="text-emerald-400 text-sm font-semibold">Rekomendasi AI</span>
          </div>
          <p className="text-gray-300 text-xs leading-relaxed">{aiInsight}</p>
        </div>
      )}

      {/* Modal Semua Transaksi */}
      {showAll && (
        <div className="fixed inset-0 bg-[#0f1117] z-50 max-w-md mx-auto flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2b35]">
            <h3 className="text-white font-semibold text-base">Semua Transaksi</h3>
            <button onClick={() => setShowAll(false)} className="text-gray-400 hover:text-white p-1">
              <X size={20} />
            </button>
          </div>

          <div className="px-5 py-3 space-y-3 border-b border-[#2a2b35]">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Cari transaksi atau kategori..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#1a1b23] border border-[#2a2b35] rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex gap-2">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'expense', label: 'Pengeluaran' },
                { id: 'income', label: 'Pemasukan' },
                { id: 'transfer', label: 'Transfer' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTypeFilter(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    typeFilter === t.id
                      ? 'bg-emerald-500 text-white'
                      : 'bg-[#1a1b23] text-gray-400 border border-[#2a2b35]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
            {allTx.length === 0 ? (
              <p className="text-center text-gray-500 text-sm py-10">Tidak ada transaksi ditemukan</p>
            ) : (
              allTx.map((tx) => <TransactionRow key={tx.id} tx={tx} onDelete={onDelete} />)
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default TransactionList
