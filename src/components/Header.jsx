import { useState } from 'react'
import { Bell, ShieldAlert, X } from 'lucide-react'
import { formatRp } from '../utils/format'

function Header({ dailySpent = 0, dailyLimit = 250000, onUpdateDailyLimit }) {
  const [showNotif, setShowNotif] = useState(false)
  const [showLimitModal, setShowLimitModal] = useState(false)
  const [limitInput, setLimitInput] = useState(String(dailyLimit))
  const [saving, setSaving] = useState(false)

  const pct = dailyLimit > 0 ? Math.round((dailySpent / dailyLimit) * 100) : 0

  async function handleSaveLimit(e) {
    e.preventDefault()
    const num = Number(limitInput)
    if (!num || num <= 0) return
    setSaving(true)
    try {
      await onUpdateDailyLimit(num)
      setShowLimitModal(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <header className="flex items-center justify-between px-5 pt-4 pb-3">
        {/* Kiri: Logo + Nama Aplikasi */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-xl flex items-center justify-center text-white font-bold text-base shadow-lg shadow-emerald-500/25">
            I
          </div>
          <span className="text-white text-xl" style={{ fontFamily: "'Righteous', cursive" }}>
            IzzyTracker
          </span>
        </div>

        {/* Kanan: Tombol Batas Harian + Lonceng */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setLimitInput(String(dailyLimit))
              setShowLimitModal(true)
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium border transition-colors ${
              pct >= 100
                ? 'bg-red-500/15 border-red-500/40 text-red-400'
                : pct >= 80
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : 'bg-[#161e2e] border-[#263147] text-emerald-400 hover:border-emerald-500/40'
            }`}
            title="Atur batas pengeluaran harian"
          >
            <ShieldAlert size={13} />
            <span>Batas Harian</span>
          </button>

          <button
            onClick={() => setShowNotif((v) => !v)}
            className="relative text-gray-400 hover:text-white transition-colors p-1.5 rounded-full bg-[#161e2e] border border-[#263147]"
            title="Notifikasi"
          >
            <Bell size={18} />
            {pct >= 80 && (
              <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-red-500 rounded-full"></span>
            )}
          </button>
        </div>
      </header>

      {/* Popover Notifikasi */}
      {showNotif && (
        <div className="mx-5 mb-3 p-3.5 rounded-xl bg-gradient-to-r from-[#161f30] to-[#191d2d] border border-[#2a354b] text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white">Status Kuota Harian</span>
            <button onClick={() => setShowNotif(false)} className="text-gray-400 hover:text-white">
              <X size={14} />
            </button>
          </div>
          <p className="text-gray-300">
            {pct >= 100
              ? `⚠️ Peringatan! Pengeluaran hari ini (${formatRp(dailySpent)}) sudah mencapai/melebihi batas saldo harian (${formatRp(dailyLimit)}).`
              : pct >= 80
              ? `⚡ Hati-hati! Pemakaian kuota harian sudah mencapai ${pct}%.`
              : `✅ Pengeluaran hari ini masih aman (${pct}% dari batas ${formatRp(dailyLimit)}).`}
          </p>
        </div>
      )}

      {/* Modal Atur Batas Saldo Harian */}
      {showLimitModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveLimit}
            className="w-full max-w-sm bg-gradient-to-b from-[#182032] to-[#121722] border border-[#2a354b] rounded-2xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-white font-semibold">Batas Saldo Harian</h3>
              <button type="button" onClick={() => setShowLimitModal(false)} className="text-gray-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-gray-400">
              Tentukan maksimal uang yang boleh keluar per hari. IzzyTracker akan memberi peringatan otomatis jika mendekati atau mencapai batas ini.
            </p>
            <div>
              <label className="text-xs text-gray-300 block mb-1.5">Maksimal Pengeluaran Harian (Rp)</label>
              <input
                type="number"
                min="1000"
                step="1000"
                value={limitInput}
                onChange={(e) => setLimitInput(e.target.value)}
                className="w-full bg-[#0d131f] border border-[#2a354b] rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                required
              />
              <div className="flex gap-1.5 mt-2">
                {[100000, 250000, 500000, 1000000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLimitInput(String(preset))}
                    className="flex-1 py-1 rounded-lg bg-[#1d2638] hover:bg-[#26324a] text-[11px] text-gray-300 border border-[#2d3a54]"
                  >
                    {preset >= 1000000 ? '1 Jt' : `${preset / 1000}rb`}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowLimitModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#222b3d] text-gray-300 text-sm font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-semibold disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Simpan Batas'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}

export default Header
