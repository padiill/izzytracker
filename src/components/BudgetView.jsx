import { useState, useEffect } from 'react'
import { Pencil, Plus, Trash2, X, Target, Wallet } from 'lucide-react'
import { api } from '../api/client'
import { EXPENSE_CATEGORIES, formatRp, formatMonthLabel, getCategoryMeta } from '../utils/format'
import WalletManager from './WalletManager'

function BudgetView({ wallets, refreshKey, onRefresh }) {
  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const [subTab, setSubTab] = useState('budget')
  const [data, setData] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [category, setCategory] = useState('Makanan')
  const [limitAmount, setLimitAmount] = useState('1500000')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.getBudgets(currentMonth).then(setData).catch(console.error)
  }, [currentMonth, refreshKey])

  function openCreate() {
    setEditId(null)
    setCategory('Makanan')
    setLimitAmount('1500000')
    setShowModal(true)
  }

  function openEdit(b) {
    setEditId(b.id)
    setCategory(b.category)
    setLimitAmount(String(b.limit_amount))
    setShowModal(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    try {
      if (editId) {
        await api.updateBudget(editId, { limit_amount: Number(limitAmount) })
      } else {
        await api.createBudget({
          category,
          limit_amount: Number(limitAmount),
          month: currentMonth,
        })
      }
      setShowModal(false)
      onRefresh()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    await api.deleteBudget(id)
    onRefresh()
  }

  const totalAllocated = data?.totalAllocated || 0
  const totalSpent = data?.totalSpent || 0
  const totalRemaining = data?.totalRemaining || 0
  const usedPct = totalAllocated > 0 ? Math.min(100, Math.round((totalSpent / totalAllocated) * 1000) / 10) : 0
  const ringCircumference = 2 * Math.PI * 24
  const ringOffset = ringCircumference * (1 - Math.min(100, usedPct) / 100)

  return (
    <div className="px-5 pb-28 space-y-4">
      {/* Toggle Anggaran / Kantong & Dompet */}
      <div className="flex bg-[#1a1b23] border border-[#2a2b35] rounded-full p-1">
        <button
          onClick={() => setSubTab('budget')}
          className={`flex-1 py-2 rounded-full text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            subTab === 'budget' ? 'bg-[#252836] text-emerald-400' : 'text-gray-400'
          }`}
        >
          <Target size={14} /> Anggaran
        </button>
        <button
          onClick={() => setSubTab('wallets')}
          className={`flex-1 py-2 rounded-full text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            subTab === 'wallets' ? 'bg-[#252836] text-emerald-400' : 'text-gray-400'
          }`}
        >
          <Wallet size={14} /> Kantong & Dompet
        </button>
      </div>

      {subTab === 'wallets' ? (
        <WalletManager wallets={wallets} onRefresh={onRefresh} embedded />
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-white font-semibold text-base">{formatMonthLabel(currentMonth)}</h2>
            <span className="text-xs text-emerald-400 bg-emerald-500/15 px-2.5 py-1 rounded-full">
              {totalRemaining >= 0 ? 'On Track 👍' : 'Melebihi Batas ⚠️'}
            </span>
          </div>

          {/* Kartu Sisa Anggaran */}
          <div className="p-4 rounded-2xl bg-[#1a1b23] border border-[#2a2b35]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-gray-400 uppercase tracking-wider">Sisa Anggaran Bulan Ini</p>
                <p className={`text-2xl font-bold mt-1 ${totalRemaining >= 0 ? 'text-white' : 'text-red-400'}`}>
                  {totalRemaining < 0 ? '-' : ''}
                  {formatRp(totalRemaining)}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  dari total alokasi {formatRp(totalAllocated)}
                </p>
              </div>

              {/* Circular progress */}
              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 60 60">
                  <circle cx="30" cy="30" r="24" fill="none" stroke="#2a2b35" strokeWidth="6" />
                  <circle
                    cx="30"
                    cy="30"
                    r="24"
                    fill="none"
                    stroke={usedPct > 100 ? '#f87171' : '#34d399'}
                    strokeWidth="6"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-xs font-bold text-white">{Math.round(usedPct)}%</span>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-gray-400">Total Pengeluaran: {formatRp(totalSpent)}</span>
                <span className="text-emerald-400 font-medium">{usedPct}%</span>
              </div>
              <div className="w-full h-2 bg-[#2a2b35] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${usedPct > 100 ? 'bg-red-500' : 'bg-emerald-400'}`}
                  style={{ width: `${Math.min(100, usedPct)}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Progres Kategori */}
          <div className="flex items-center justify-between pt-1">
            <h3 className="text-white font-semibold text-base">Progres Kategori</h3>
            <span className="text-xs text-gray-400">{data?.budgets?.length || 0} Pos Aktif</span>
          </div>

          <div className="space-y-3">
            {(data?.budgets || []).map((b) => {
              const meta = getCategoryMeta(b.category)
              const IconComp = meta.icon
              const over = b.spent > b.limit_amount
              return (
                <div key={b.id} className="p-4 rounded-2xl bg-[#1a1b23] border border-[#2a2b35]">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${meta.color}`}>
                        <IconComp size={18} />
                      </div>
                      <div>
                        <p className="text-white text-sm font-semibold">{b.category}</p>
                        <p className={`text-xs ${over ? 'text-red-400' : 'text-gray-400'}`}>
                          {over ? `Lewat ${formatRp(b.spent - b.limit_amount)}` : `Sisa ${formatRp(b.remaining)}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEdit(b)}
                        className="w-8 h-8 rounded-full bg-[#252836] text-gray-300 hover:text-white flex items-center justify-center"
                        title="Edit anggaran"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(b.id)}
                        className="w-8 h-8 rounded-full bg-[#252836] text-gray-400 hover:text-red-400 flex items-center justify-center"
                        title="Hapus anggaran"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-gray-300 font-medium">
                      {formatRp(b.spent)} <span className="text-gray-500">/ {formatRp(b.limit_amount)}</span>
                    </span>
                    <span className={over ? 'text-red-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                      {b.percentage}%
                    </span>
                  </div>

                  <div className="w-full h-2 bg-[#2a2b35] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, b.percentage)}%`,
                        backgroundColor: over ? '#f87171' : meta.hex,
                      }}
                    ></div>
                  </div>
                </div>
              )
            })}
          </div>

          <button
            onClick={openCreate}
            className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 transition-colors text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
          >
            <Plus size={18} />
            <span>Pasang Anggaran Baru</span>
          </button>
        </>
      )}

      {/* Modal Tambah/Edit Anggaran */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-sm bg-[#1a1b23] border border-[#2a2b35] rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-white font-semibold">
                {editId ? `Edit Anggaran ${category}` : 'Pasang Anggaran Baru'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            {!editId && (
              <div>
                <label className="text-xs text-gray-400 block mb-1.5">Kategori</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#0f1117] border border-[#2a2b35] rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="text-xs text-gray-400 block mb-1.5">Batas Anggaran Bulanan (Rp)</label>
              <input
                type="number"
                min="10000"
                step="10000"
                value={limitAmount}
                onChange={(e) => setLimitAmount(e.target.value)}
                className="w-full bg-[#0f1117] border border-[#2a2b35] rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#2a2b35] text-gray-300 text-sm font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-white text-sm font-semibold disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default BudgetView
