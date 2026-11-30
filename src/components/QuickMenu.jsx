import { ArrowRightLeft, ChartLine, Receipt, FileDown } from 'lucide-react'

function QuickMenu({ onTransfer, onAnalytics, onBill, onExport }) {
  const menus = [
    { icon: ArrowRightLeft, label: 'Transfer', color: 'bg-blue-500/15 text-blue-400', onClick: onTransfer },
    { icon: ChartLine, label: 'Analisis', color: 'bg-purple-500/15 text-purple-400', onClick: onAnalytics },
    { icon: Receipt, label: 'Tagihan', color: 'bg-orange-500/15 text-orange-400', onClick: onBill },
    { icon: FileDown, label: 'Ekspor', color: 'bg-emerald-500/15 text-emerald-400', onClick: onExport },
  ]

  return (
    <section className="mx-5 mt-4">
      <div className="flex justify-between">
        {menus.map((item) => (
          <button
            key={item.label}
            onClick={item.onClick}
            className="flex flex-col items-center gap-2 flex-1 group active:scale-95 transition-transform"
          >
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center border border-white/5 shadow-md transition-all duration-200 group-hover:scale-110 group-hover:shadow-lg ${item.color}`}
            >
              <item.icon size={21} />
            </div>
            <span className="text-xs text-gray-300 group-hover:text-white transition-colors">{item.label}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

export default QuickMenu
