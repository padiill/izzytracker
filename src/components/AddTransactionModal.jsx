import { useState } from 'react'
import { ArrowLeft, CheckCircle2, Delete } from 'lucide-react'
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  formatRp,
  terbilangRupiah,
} from '../utils/format'

function AddTransactionModal({
  wallets = [],
  initialType = 'expense',
  initialCategory = 'Makanan',
  onClose,
  onSave,
}) {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const defaultDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`

  const [type, setType] = useState(initialType)
  const [amountStr, setAmountStr] = useState('0')
  const [category, setCategory] = useState(initialCategory)
  const [walletId, setWalletId] = useState(wallets[0]?.id ? String(wallets[0].id) : '')
  const [toWalletId, setToWalletId] = useState(wallets[1]?.id ? String(wallets[1].id) : '')
  const [dateTime, setDateTime] = useState(defaultDate)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const amountNum = Number(amountStr) || 0
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  function handleTypeSwitch(nextType) {
    setType(nextType)
    if (nextType === 'income') setCategory('Gaji')
    else if (nextType === 'expense') setCategory('Makanan')
  }

  function appendDigit(d) {
    setAmountStr((prev) => {
      if (prev === '0') return d === '00' ? '0' : d
      if (prev.length >= 11) return prev
      return prev + d
    })
  }

  function addQuick(val) {
    setAmountStr((prev) => String((Number(prev) || 0) + val))
  }

  function handleBackspace() {
    setAmountStr((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)))
  }

  async function handleSubmit() {
    setError('')
    if (amountNum <= 0) {
      setError('Masukkan nominal lebih dari Rp 0')
      return
    }
    if (!walletId) {
      setError('Pilih sumber dana terlebih dahulu')
      return
    }
    if (type === 'transfer' && (!toWalletId || walletId === toWalletId)) {
      setError('Pilih dompet tujuan yang berbeda dari sumber dana')
      return
    }

    setSubmitting(true)
    try {
      await onSave({
        type,
        title: note.trim() || (type === 'transfer' ? 'Transfer Antar Dompet' : category),
        category: type === 'transfer' ? 'Transfer' : category,
        wallet_id: Number(walletId),
        to_wallet_id: type === 'transfer' ? Number(toWalletId) : null,
        amount: amountNum,
        date: dateTime.replace('T', ' '),
        note: note.trim(),
      })
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const accentBtn =
    type === 'income'
      ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
      : type === 'transfer'
      ? 'bg-gradient-to-r from-blue-500 to-indigo-500'
      : 'bg-gradient-to-r from-rose-400 to-red-600'

  return (
    <div className="fixed inset-0 bg-[#0f1117] z-50 max-w-md mx-auto flex flex-col overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#2a2b35]">
        <button onClick={onClose} className="text-gray-300 hover:text-white p-1">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-white font-semibold text-base">Catat Transaksi</h2>
        <div className="w-7"></div>
      </div>

      <div className="px-5 py-4 space-y-4 flex-1">
        {/* Tipe Transaksi */}
        <div className="flex bg-[#1a1b23] border border-[#2a2b35] rounded-full p-1">
          {[
            { id: 'expense', label: 'Pengeluaran', active: 'bg-red-600 text-white' },
            { id: 'income', label: 'Pemasukan', active: 'bg-emerald-500 text-white' },
            { id: 'transfer', label: 'Transfer', active: 'bg-blue-500 text-white' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => handleTypeSwitch(t.id)}
              className={`flex-1 py-2 rounded-full text-xs font-semibold transition-colors ${
                type === t.id ? t.active : 'text-gray-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Nominal Besar */}
        <div className="text-center py-2">
          <div className="flex items-baseline justify-center gap-1.5">
            <span className="text-rose-400 font-semibold text-lg">Rp</span>
            <span className="text-4xl font-bold text-white tracking-tight">
              {amountNum.toLocaleString('id-ID')}
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-1">{terbilangRupiah(amountNum)}</p>

          {/* Chip tambah cepat */}
          <div className="flex justify-center gap-2 mt-3">
            {[
              { label: '+10rb', val: 10000 },
              { label: '+50rb', val: 50000 },
              { label: '+100rb', val: 100000 },
              { label: '+500rb', val: 500000 },
            ].map((chip) => (
              <button
                key={chip.label}
                onClick={() => addQuick(chip.val)}
                className="px-3 py-1 rounded-full bg-[#1a1b23] border border-[#2a2b35] hover:border-emerald-500/50 text-xs text-gray-300"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Kategori (jika bukan transfer) */}
        {type !== 'transfer' && (
          <div>
            <p className="text-xs font-medium text-gray-300 mb-2">Pilih Kategori</p>
            <div className="grid grid-cols-4 gap-2">
              {categories.map((cat) => {
                const selected = category === cat.id
                return (
                  <button
                    key={cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-[#252836] border-emerald-500/60'
                        : 'bg-[#1a1b23] border-[#2a2b35] hover:border-gray-600'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${cat.color}`}>
                      <cat.icon size={18} />
                    </div>
                    <span className="text-[11px] text-gray-300 truncate w-full text-center">{cat.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Sumber Dana & Tujuan Transfer */}
        <div className="space-y-2.5">
          <div className="bg-[#1a1b23] border border-[#2a2b35] rounded-xl px-3.5 py-2.5">
            <label className="text-[11px] text-gray-400 block">
              {type === 'income' ? 'Masuk ke Dompet' : 'Sumber Dana'}
            </label>
            <select
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="w-full bg-transparent text-white text-sm font-medium mt-0.5 focus:outline-none"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id} className="bg-[#1a1b23] text-white">
                  {w.name} (Saldo {formatRp(w.balance)})
                </option>
              ))}
            </select>
          </div>

          {type === 'transfer' && (
            <div className="bg-[#1a1b23] border border-[#2a2b35] rounded-xl px-3.5 py-2.5">
              <label className="text-[11px] text-gray-400 block">Tujuan Transfer</label>
              <select
                value={toWalletId}
                onChange={(e) => setToWalletId(e.target.value)}
                className="w-full bg-transparent text-white text-sm font-medium mt-0.5 focus:outline-none"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id} className="bg-[#1a1b23] text-white">
                    {w.name} (Saldo {formatRp(w.balance)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Waktu Transaksi */}
          <div className="bg-[#1a1b23] border border-[#2a2b35] rounded-xl px-3.5 py-2.5">
            <label className="text-[11px] text-gray-400 block">Waktu Transaksi</label>
            <input
              type="datetime-local"
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
              className="w-full bg-transparent text-white text-sm mt-0.5 focus:outline-none"
            />
          </div>

          {/* Catatan */}
          <input
            type="text"
            placeholder="Catatan (contoh: Makan siang ayam geprek)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full bg-[#1a1b23] border border-[#2a2b35] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Keypad angka */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0'].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => appendDigit(key)}
              className="py-3 rounded-xl bg-[#1a1b23] border border-[#2a2b35] hover:bg-[#232530] text-white font-semibold text-lg active:scale-95 transition"
            >
              {key}
            </button>
          ))}
          <button
            type="button"
            onClick={handleBackspace}
            className="py-3 rounded-xl bg-[#1a1b23] border border-[#2a2b35] hover:bg-[#232530] text-rose-400 flex items-center justify-center active:scale-95 transition"
          >
            <Delete size={20} />
          </button>
        </div>

        {error && <p className="text-red-400 text-xs text-center">{error}</p>}

        {/* Tombol Simpan */}
        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className={`w-full py-3.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 ${accentBtn}`}
        >
          <CheckCircle2 size={18} />
          <span>{submitting ? 'Menyimpan...' : `Simpan Transaksi (${formatRp(amountNum)})`}</span>
        </button>
      </div>
    </div>
  )
}

export default AddTransactionModal
