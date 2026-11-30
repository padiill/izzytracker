import {
  Utensils,
  Car,
  ShoppingBag,
  Zap,
  Gamepad2,
  HeartPulse,
  BookOpen,
  MoreHorizontal,
  Briefcase,
  Gift,
  TrendingUp,
  ArrowRightLeft,
  Landmark,
  Wallet,
  Smartphone,
  PiggyBank,
} from 'lucide-react'

export function formatRp(num, withPrefix = true) {
  const abs = Math.abs(Number(num) || 0)
  const formatted = abs.toLocaleString('id-ID')
  return withPrefix ? `Rp ${formatted}` : formatted
}

export function formatShortRp(num) {
  const n = Math.abs(Number(num) || 0)
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2).replace(/\.00$/, '')} Jt`
  if (n >= 1_000) return `${Math.round(n / 1_000)} Rb`
  return String(n)
}

export function formatTxDate(dateStr) {
  if (!dateStr) return ''
  const [datePart, timePart = ''] = dateStr.split(' ')
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const yest = new Date(now)
  yest.setDate(yest.getDate() - 1)
  const yesterday = `${yest.getFullYear()}-${pad(yest.getMonth() + 1)}-${pad(yest.getDate())}`

  if (datePart === today) return `Hari ini${timePart ? `, ${timePart}` : ''}`
  if (datePart === yesterday) return `Kemarin${timePart ? `, ${timePart}` : ''}`

  const [, m, d] = datePart.split('-')
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
  return `${Number(d)} ${months[Number(m) - 1] || m}`
}

export function formatMonthLabel(ym) {
  if (!ym) return ''
  const [y, m] = ym.split('-')
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ]
  return `${months[Number(m) - 1] || m} ${y}`
}

export function shiftMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

// Konversi angka ke teks Bahasa Indonesia sederhana
export function terbilangRupiah(angka) {
  const n = Math.floor(Number(angka) || 0)
  if (n === 0) return 'Nol rupiah'
  const satuan = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas']
  const baca = (x) => {
    if (x < 12) return satuan[x]
    if (x < 20) return `${baca(x - 10)} belas`
    if (x < 100) return `${baca(Math.floor(x / 10))} puluh ${baca(x % 10)}`.trim()
    if (x < 200) return `seratus ${baca(x - 100)}`.trim()
    if (x < 1000) return `${baca(Math.floor(x / 100))} ratus ${baca(x % 100)}`.trim()
    if (x < 2000) return `seribu ${baca(x - 1000)}`.trim()
    if (x < 1_000_000) return `${baca(Math.floor(x / 1000))} ribu ${baca(x % 1000)}`.trim()
    if (x < 1_000_000_000) return `${baca(Math.floor(x / 1_000_000))} juta ${baca(x % 1_000_000)}`.trim()
    return `${baca(Math.floor(x / 1_000_000_000))} miliar ${baca(x % 1_000_000_000)}`.trim()
  }
  const text = baca(n).replace(/\s+/g, ' ').trim()
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} rupiah`
}

export const EXPENSE_CATEGORIES = [
  { id: 'Makanan', label: 'Makanan', icon: Utensils, color: 'bg-rose-500/20 text-rose-400', hex: '#fb7185' },
  { id: 'Transport', label: 'Transport', icon: Car, color: 'bg-indigo-500/20 text-indigo-400', hex: '#818cf8' },
  { id: 'Belanja', label: 'Belanja', icon: ShoppingBag, color: 'bg-cyan-500/20 text-cyan-400', hex: '#22d3ee' },
  { id: 'Tagihan', label: 'Tagihan', icon: Zap, color: 'bg-amber-500/20 text-amber-400', hex: '#fbbf24' },
  { id: 'Hiburan', label: 'Hiburan', icon: Gamepad2, color: 'bg-emerald-500/20 text-emerald-400', hex: '#34d399' },
  { id: 'Kesehatan', label: 'Kesehatan', icon: HeartPulse, color: 'bg-pink-500/20 text-pink-400', hex: '#f472b6' },
  { id: 'Edukasi', label: 'Edukasi', icon: BookOpen, color: 'bg-blue-500/20 text-blue-400', hex: '#60a5fa' },
  { id: 'Lainnya', label: 'Lainnya', icon: MoreHorizontal, color: 'bg-gray-500/20 text-gray-400', hex: '#9ca3af' },
]

export const INCOME_CATEGORIES = [
  { id: 'Gaji', label: 'Gaji', icon: Briefcase, color: 'bg-emerald-500/20 text-emerald-400', hex: '#34d399' },
  { id: 'Bonus', label: 'Bonus', icon: Gift, color: 'bg-amber-500/20 text-amber-400', hex: '#fbbf24' },
  { id: 'Investasi', label: 'Investasi', icon: TrendingUp, color: 'bg-cyan-500/20 text-cyan-400', hex: '#22d3ee' },
  { id: 'Lainnya', label: 'Lainnya', icon: MoreHorizontal, color: 'bg-gray-500/20 text-gray-400', hex: '#9ca3af' },
]

export function getCategoryMeta(category) {
  if (category === 'Transfer') {
    return { id: 'Transfer', label: 'Transfer', icon: ArrowRightLeft, color: 'bg-blue-500/20 text-blue-400', hex: '#60a5fa' }
  }
  return (
    EXPENSE_CATEGORIES.find((c) => c.id === category) ||
    INCOME_CATEGORIES.find((c) => c.id === category) ||
    EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1]
  )
}

export const WALLET_ICONS = {
  Landmark,
  Wallet,
  Smartphone,
  PiggyBank,
}

export const WALLET_COLORS = {
  blue: 'bg-blue-500/15 text-blue-400',
  emerald: 'bg-emerald-500/15 text-emerald-400',
  purple: 'bg-purple-500/15 text-purple-400',
  amber: 'bg-amber-500/15 text-amber-400',
  rose: 'bg-rose-500/15 text-rose-400',
}
