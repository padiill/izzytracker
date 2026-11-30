import { WALLET_ICONS, WALLET_COLORS, formatRp } from '../utils/format'

function WalletSection({ wallets = [], onManage }) {
  return (
    <section className="mx-5 mt-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-white font-semibold text-base">Dompet & Rekening</h3>
          <span className="text-xs text-gray-400 bg-[#1a1b23] border border-[#2a2b35] px-2 py-0.5 rounded-full">
            {wallets.length} Akun
          </span>
        </div>
        <button onClick={onManage} className="text-emerald-400 text-sm font-medium hover:underline">
          Kelola
        </button>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
        {wallets.map((acc) => {
          const IconComp = WALLET_ICONS[acc.icon] || WALLET_ICONS.Wallet
          const colorClass = WALLET_COLORS[acc.color] || WALLET_COLORS.emerald
          return (
            <div
              key={acc.id}
              onClick={onManage}
              className="min-w-[155px] flex-1 bg-gradient-to-br from-[#161e2e] to-[#121722] border border-[#253047] hover:border-emerald-500/40 active:scale-[0.98] transition-all rounded-xl p-3.5 cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colorClass}`}>
                  <IconComp size={16} />
                </div>
                <span className="text-gray-400 text-[11px]">{acc.type}</span>
              </div>
              <p className="text-gray-300 text-xs font-medium truncate">{acc.name}</p>
              <p className="text-white font-bold text-sm mt-0.5">{formatRp(acc.balance)}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default WalletSection
