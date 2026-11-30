import { useState } from 'react'
import { Plus, Pencil, Trash2, X, AlertTriangle } from 'lucide-react'
import { api } from '../api/client'
import { WALLET_ICONS, WALLET_COLORS, formatRp } from '../utils/format'

function WalletManager({ wallets = [], onRefresh, embedded = false }) {
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [name, setName] = useState('')
  const [type, setType] = useState('E-Wallet')
  const [balance, setBalance] = useState('0')
  const [icon, setIcon] = useState('Wallet')
  const [color, setColor] = useState('emerald')
  const [saving, setSaving] = useState(false)

  const total = wallets.reduce((s, w) => s + w.balance, 0)

  function openCreate() {
    setEditItem(null)
    setName('')
    setType('E-Wallet')
    setBalance('0')
    setIcon('Wallet')
    setColor('emerald')
    setShowModal(true)
  }

  function openEdit(w) {
    setEditItem(w)
    setName(w.name)
    setType(w.type)
    setBalance(String(w.balance))
    setIcon(w.icon)
    setColor(w.color)
    setShowModal(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      const payload = { name: name.trim(), type, balance: Number(balance) || 0, icon, color }
      if (editItem) {
        await api.updateWallet(editItem.id, payload)
      } else {
        await api.createWallet(payload)
      }
      setShowModal(false)
      onRefresh()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    await api.deleteWallet(id)
    onRefresh()
  }

  return (
    <div className={embedded ? 'space-y-4' : 'px-5 pb-28 space-y-4'}>
      <div className="p-4 rounded-2xl bg-[#1a1b23] border border-[#2a2b35]">
        <p className="text-xs text-gray-400">Total Saldo Semua Kantong</p>
        <p className="text-2xl font-bold text-white mt-1">{formatRp(total)}</p>
        <p className="text-xs text-emerald-400 mt-1">{wallets.length} Dompet & Rekening aktif</p>
      </div>

      <div className="space-y-2.5">
        {wallets.map((w) => {
          const IconComp = WALLET_ICONS[w.icon] || WALLET_ICONS.Wallet
          const colorClass = WALLET_COLORS[w.color] || WALLET_COLORS.emerald
          return (
            <div
              key={w.id}
              className="flex items-center gap-3 p-4 rounded-2xl bg-[#1a1b23] border border-[#2a2b35]"
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${colorClass}`}>
                <IconComp size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-semibold truncate">{w.name}</p>
                <p className="text-gray-400 text-xs">{w.type}</p>
              </div>
              <div className="text-right mr-1">
                <p className="text-white font-bold text-sm">{formatRp(w.balance)}</p>
              </div>
              <button
                onClick={() => openEdit(w)}
                className="p-2 rounded-lg bg-[#252836] text-gray-300 hover:text-white"
                title="Edit dompet"
              >
                <Pencil size={14} />
              </button>
              <button
                onClick={() => setConfirmDelete(w)}
                className="p-2 rounded-lg bg-[#252836] text-gray-400 hover:text-red-400"
                title="Hapus dompet"
              >
                <Trash2 size={14} />
              </button>
            </div>
          )
        })}
      </div>

      <button
        onClick={openCreate}
        className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 transition-colors text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
      >
        <Plus size={18} />
        <span>Tambah Dompet / Rekening</span>
      </button>

      {confirmDelete && (
        <div
          onClick={() => setConfirmDelete(null)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-[#1a1b23] border border-[#2a2b35] rounded-2xl p-5 space-y-4 shadow-2xl animate-pop-in"
          >
            <div className="flex items-center gap-2.5 text-rose-400">
              <div className="w-9 h-9 rounded-xl bg-rose-500/15 flex items-center justify-center shrink-0">
                <AlertTriangle size={18} />
              </div>
              <div>
                <h4 className="text-white font-semibold text-sm">Hapus Dompet {confirmDelete.name}?</h4>
                <p className="text-gray-400 text-xs">Semua riwayat transaksi di dompet ini ikut terhapus.</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#2a2b35] text-gray-200 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                onClick={async () => {
                  await handleDelete(confirmDelete.id)
                  setConfirmDelete(null)
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-sm bg-[#1a1b23] border border-[#2a2b35] rounded-2xl p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-white font-semibold">{editItem ? 'Edit Dompet' : 'Tambah Dompet Baru'}</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="text-xs text-gray-400 block mb-1">Nama Dompet / Rekening</label>
              <input
                type="text"
                placeholder="Contoh: Bank Mandiri / Dana"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#0f1117] border border-[#2a2b35] rounded-xl px-3.5 py-2 text-white text-sm focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs text-gray-400 block mb-1">Tipe</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full bg-[#0f1117] border border-[#2a2b35] rounded-xl px-3 py-2 text-white text-sm focus:outline-none"
                >
                  <option value="Utama">Utama</option>
                  <option value="E-Wallet">E-Wallet</option>
                  <option value="Tabungan">Tabungan</option>
                  <option value="Investasi">Investasi</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">Warna</label>
                <select
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full bg-[#0f1117] border border-[#2a2b35] rounded-xl px-3 py-2 text-white text-sm focus:outline-none"
                >
                  <option value="emerald">Hijau</option>
                  <option value="blue">Biru</option>
                  <option value="purple">Ungu</option>
                  <option value="amber">Kuning</option>
                  <option value="rose">Merah</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-gray-400 block mb-1">Saldo Saat Ini (Rp)</label>
              <input
                type="number"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className="w-full bg-[#0f1117] border border-[#2a2b35] rounded-xl px-3.5 py-2 text-white text-sm focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div className="flex gap-2 pt-1">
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

export default WalletManager
