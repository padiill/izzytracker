import { useState, useEffect } from 'react'
import { ChevronRight, Trash2, Search, X, Calendar, Wallet, FileText, Tag, Pencil, AlertTriangle } from 'lucide-react'
import { getCategoryMeta, formatRp, formatTxDate } from '../utils/format'
import { api } from '../api/client'

function TransactionRow({ tx, onSelect, onDelete }) {
  const meta = getCategoryMeta(tx.category)
  const IconComp = meta.icon
  const isIncome = tx.type === 'income'
  const isTransfer = tx.type === 'transfer'

  return (
    <div
      onClick={() => onSelect && onSelect(tx)}
      className="flex items-center gap-3 bg-gradient-to-r from-[#161e2e] to-[#131824] border border-[#253047] hover:border-emerald-500/30 active:scale-[0.99] transition-all rounded-xl p-3.5 group cursor-pointer"
    >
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
          onClick={(e) => {
            e.stopPropagation()
            onDelete(tx.id)
          }}
          className="text-gray-600 hover:text-red-400 transition-colors p-1 shrink-0"
          title="Hapus transaksi"
        >
          <Trash2 size={15} />
        </button>
      )}
    </div>
  )
}

function TransactionList({ transactions = [], onDelete, onEdit }) {
  const [showAll, setShowAll] = useState(false)
  const [allTx, setAllTx] = useState([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [selectedTx, setSelectedTx] = useState(null)
  const [confirmDeleteTx, setConfirmDeleteTx] = useState(null)

  useEffect(() => {
    if (!showAll) return
    api.getTransactions({ type: typeFilter, search }).then(setAllTx).catch(console.error)
  }, [showAll, typeFilter, search, transactions])

  return (
    <section className="mx-5 mt-6 pb-28">
      <div className="flex items-start justify-between mb-1">
        <div>
          <h3 className="text-white font-semibold text-base">Transaksi Terbaru</h3>
          <p className="text-gray-500 text-xs mt-0.5">Ketuk transaksi untuk melihat detail catatan</p>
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
          <div className="text-center py-8 bg-[#141b29] border border-[#253047] rounded-xl text-gray-500 text-sm">
            Belum ada transaksi. Tekan tombol <span className="text-emerald-400 font-semibold">+ Catat</span> untuk memulai!
          </div>
        ) : (
          transactions.map((tx) => (
            <TransactionRow
              key={tx.id}
              tx={tx}
              onSelect={setSelectedTx}
              onDelete={onDelete ? () => setConfirmDeleteTx(tx) : null}
            />
          ))
        )}
      </div>

      {/* Modal Detail Catatan Transaksi */}
      {selectedTx && (
        <div
          onClick={() => setSelectedTx(null)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-gradient-to-b from-[#182032] to-[#121722] border border-[#2a354b] rounded-2xl p-5 space-y-4 shadow-2xl animate-pop-in"
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  selectedTx.type === 'income'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : selectedTx.type === 'transfer'
                    ? 'bg-blue-500/15 text-blue-400'
                    : 'bg-rose-500/15 text-rose-400'
                }`}
              >
                {selectedTx.type === 'income'
                  ? 'Pemasukan'
                  : selectedTx.type === 'transfer'
                  ? 'Transfer'
                  : 'Pengeluaran'}
              </span>
              <button onClick={() => setSelectedTx(null)} className="text-gray-400 hover:text-white p-1">
                <X size={18} />
              </button>
            </div>

            <div>
              <p
                className={`text-2xl font-bold ${
                  selectedTx.type === 'income'
                    ? 'text-emerald-400'
                    : selectedTx.type === 'transfer'
                    ? 'text-blue-400'
                    : 'text-rose-400'
                }`}
              >
                {selectedTx.type === 'income' ? '+' : selectedTx.type === 'transfer' ? '⇄ ' : '-'}
                {formatRp(selectedTx.amount)}
              </p>
              <p className="text-white font-semibold text-base mt-1">{selectedTx.title}</p>
            </div>

            <div className="space-y-2.5 bg-[#0e1420] border border-[#222c40] rounded-xl p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-gray-400">
                  <Tag size={13} /> Kategori
                </span>
                <span className="text-white font-medium">{selectedTx.category}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-gray-400">
                  <Wallet size={13} /> {selectedTx.type === 'transfer' ? 'Dari → Ke' : 'Dompet'}
                </span>
                <span className="text-white font-medium">
                  {selectedTx.type === 'transfer'
                    ? `${selectedTx.wallet_name} → ${selectedTx.to_wallet_name || 'Dompet'}`
                    : selectedTx.wallet_name}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-gray-400">
                  <Calendar size={13} /> Waktu
                </span>
                <span className="text-white font-medium">{selectedTx.date}</span>
              </div>
              <div className="pt-2 border-t border-[#222c40]">
                <span className="flex items-center gap-1.5 text-gray-400 mb-1">
                  <FileText size={13} /> Catatan
                </span>
                <p className="text-gray-200 leading-relaxed">
                  {selectedTx.note && selectedTx.note.trim() ? selectedTx.note : 'Tidak ada catatan tambahan.'}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              {onEdit && (
                <button
                  onClick={() => {
                    onEdit(selectedTx)
                    setSelectedTx(null)
                  }}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-500/25"
                >
                  <Pencil size={14} /> Edit
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => {
                    setConfirmDeleteTx(selectedTx)
                    setSelectedTx(null)
                  }}
                  className="px-4 py-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-semibold flex items-center gap-1.5 hover:bg-red-500/25"
                >
                  <Trash2 size={14} /> Hapus
                </button>
              )}
              <button
                onClick={() => setSelectedTx(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#222b3d] text-white text-xs font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Transaksi */}
      {confirmDeleteTx && (
        <div
          onClick={() => setConfirmDeleteTx(null)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-gradient-to-b from-[#182032] to-[#121722] border border-[#2a354b] rounded-2xl p-5 space-y-4 shadow-2xl animate-pop-in"
          >
            <div className="flex items-center gap-2.5 text-rose-400">
              <div className="w-9 h-9 rounded-xl bg-rose-500/15 flex items-center justify-center shrink-0">
                <AlertTriangle size={18} />
              </div>
              <div>
                <h4 className="text-white font-semibold text-sm">Hapus Transaksi?</h4>
                <p className="text-gray-400 text-xs">Saldo dompet akan otomatis dikembalikan.</p>
              </div>
            </div>
            <div className="bg-[#0e1420] border border-[#222c40] rounded-xl p-3 text-xs">
              <p className="text-white font-medium truncate">{confirmDeleteTx.title}</p>
              <p className="text-gray-400 mt-0.5">{formatRp(confirmDeleteTx.amount)}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmDeleteTx(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#222b3d] text-gray-200 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  onDelete(confirmDeleteTx.id)
                  setConfirmDeleteTx(null)
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Semua Transaksi */}
      {showAll && (
        <div className="fixed inset-0 bg-[#0b121c] z-50 max-w-md mx-auto flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#253047]">
            <h3 className="text-white font-semibold text-base">Semua Transaksi</h3>
            <button onClick={() => setShowAll(false)} className="text-gray-400 hover:text-white p-1">
              <X size={20} />
            </button>
          </div>

          <div className="px-5 py-3 space-y-3 border-b border-[#253047]">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Cari transaksi, kategori, atau catatan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#141b29] border border-[#253047] rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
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
                      : 'bg-[#141b29] text-gray-400 border border-[#253047]'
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
              allTx.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  tx={tx}
                  onSelect={setSelectedTx}
                  onDelete={onDelete ? () => setConfirmDeleteTx(tx) : null}
                />
              ))
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default TransactionList
