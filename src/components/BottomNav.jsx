import { Home, ChartPie, Plus, Target, Wallet } from 'lucide-react'

const navItems = [
  { id: 'home', icon: Home, label: 'Beranda' },
  { id: 'analytics', icon: ChartPie, label: 'Analitik' },
  { id: 'add', icon: Plus, label: 'Catat' },
  { id: 'budget', icon: Target, label: 'Anggaran' },
  { id: 'wallet', icon: Wallet, label: 'Dompet' },
]

function BottomNav({ activeTab, onChangeTab, onOpenAdd }) {
  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-[#1a1b23]/95 backdrop-blur border-t border-[#2a2b35] px-2 pb-2 pt-1.5 z-40">
      <div className="flex items-end justify-around">
        {navItems.map((item) => {
          if (item.id === 'add') {
            return (
              <button
                key={item.id}
                onClick={onOpenAdd}
                className="flex flex-col items-center gap-0.5 -mt-5 group active:scale-90 transition-transform"
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 group-hover:brightness-110 transition-all flex items-center justify-center shadow-lg shadow-emerald-500/40 ring-4 ring-[#0e1420]">
                  <Plus size={26} className="text-white" />
                </div>
                <span className="text-[10px] text-emerald-400 font-medium">{item.label}</span>
              </button>
            )
          }

          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              onClick={() => onChangeTab(item.id)}
              className="relative flex flex-col items-center gap-0.5 py-1 px-2.5 active:scale-90 transition-transform"
            >
              {isActive && (
                <span className="absolute -top-1.5 w-6 h-0.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]"></span>
              )}
              <item.icon
                size={20}
                className={`transition-colors ${isActive ? 'text-emerald-400' : 'text-gray-500 hover:text-gray-300'}`}
              />
              <span
                className={`text-[10px] transition-colors ${
                  isActive ? 'text-emerald-400 font-medium' : 'text-gray-500'
                }`}
              >
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

export default BottomNav
