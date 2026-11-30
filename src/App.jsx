import { useState, useEffect, useCallback } from 'react'
import { api } from './api/client'
import Header from './components/Header'
import BalanceCard from './components/BalanceCard'
import DailyExpense from './components/DailyExpense'
import QuickMenu from './components/QuickMenu'
import WalletSection from './components/WalletSection'
import TransactionList from './components/TransactionList'
import AnalyticsView from './components/AnalyticsView'
import BudgetView from './components/BudgetView'
import WalletManager from './components/WalletManager'
import AddTransactionModal from './components/AddTransactionModal'
import BottomNav from './components/BottomNav'

function App() {
  const [activeTab, setActiveTab] = useState('home')
  const [dashboard, setDashboard] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [addModal, setAddModal] = useState({ open: false, type: 'expense', category: 'Makanan', editTx: null })
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  const loadDashboard = useCallback(async () => {
    try {
      setError('')
      const data = await api.getDashboard()
      setDashboard(data)
    } catch (err) {
      setError('Gagal terhubung ke server backend. Pastikan server Express berjalan di port 3001.')
      console.error(err)
    }
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard, refreshKey])

  const triggerRefresh = () => setRefreshKey((k) => k + 1)

  async function handleSaveTransaction(payload, editId) {
    if (editId) {
      await api.updateTransaction(editId, payload)
      triggerRefresh()
      showToast('✅ Transaksi berhasil diperbarui!')
      return
    }
    await api.createTransaction(payload)
    triggerRefresh()
    if (
      payload.type === 'expense' &&
      dashboard &&
      dashboard.dailySpent + Number(payload.amount) >= dashboard.dailyLimit
    ) {
      showToast('⚠️ Transaksi disimpan, tapi pengeluaran hari ini sudah mencapai batas harian!')
    } else {
      showToast('✅ Transaksi berhasil disimpan!')
    }
  }

  async function handleDeleteTransaction(id) {
    await api.deleteTransaction(id)
    triggerRefresh()
    showToast('🗑️ Transaksi dihapus & saldo dikembalikan')
  }

  async function handleUpdateDailyLimit(limit) {
    await api.updateDailyLimit(limit)
    triggerRefresh()
    showToast('✅ Batas kuota harian diperbarui')
  }

  function handleExportCsv() {
    window.location.href = '/api/export/csv'
    showToast('📥 Mengunduh laporan CSV...')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0b121c] via-[#0e1420] to-[#090d16] text-white font-sans max-w-md mx-auto relative">
      <Header
        dailySpent={dashboard?.dailySpent || 0}
        dailyLimit={dashboard?.dailyLimit || 250000}
        onUpdateDailyLimit={handleUpdateDailyLimit}
      />

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#1f2937] border border-emerald-500/40 text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg">
          {toast}
        </div>
      )}

      {error && (
        <div className="mx-5 mb-4 p-3.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs">
          {error}
        </div>
      )}

      {!dashboard ? (
        <div className="px-5 py-16 text-center text-gray-400 text-sm">Memuat data IzzyTracker...</div>
      ) : (
        <>
          {activeTab === 'home' && (
            <>
              <BalanceCard
                totalBalance={dashboard.totalBalance}
                monthlyIncome={dashboard.monthlyIncome}
                monthlyExpense={dashboard.monthlyExpense}
              />
              <DailyExpense spent={dashboard.dailySpent} limit={dashboard.dailyLimit} />
              <QuickMenu
                onTransfer={() => setAddModal({ open: true, type: 'transfer', category: 'Transfer' })}
                onAnalytics={() => setActiveTab('analytics')}
                onBill={() => setAddModal({ open: true, type: 'expense', category: 'Tagihan' })}
                onExport={handleExportCsv}
              />
              <WalletSection wallets={dashboard.wallets} onManage={() => setActiveTab('wallet')} />
              <TransactionList
                transactions={dashboard.recentTransactions}
                aiInsight={dashboard.aiInsight}
                onDelete={handleDeleteTransaction}
                onEdit={(tx) => setAddModal({ open: true, type: tx.type, category: tx.category, editTx: tx })}
              />
            </>
          )}

          {activeTab === 'analytics' && <AnalyticsView refreshKey={refreshKey} />}

          {activeTab === 'budget' && (
            <BudgetView wallets={dashboard.wallets} refreshKey={refreshKey} onRefresh={triggerRefresh} />
          )}

          {activeTab === 'wallet' && (
            <WalletManager wallets={dashboard.wallets} onRefresh={triggerRefresh} />
          )}
        </>
      )}

      {addModal.open && dashboard && (
        <AddTransactionModal
          wallets={dashboard.wallets}
          initialType={addModal.type}
          initialCategory={addModal.category}
          editTx={addModal.editTx}
          onClose={() => setAddModal((m) => ({ ...m, open: false, editTx: null }))}
          onSave={handleSaveTransaction}
        />
      )}

      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onOpenAdd={() => setAddModal({ open: true, type: 'expense', category: 'Makanan', editTx: null })}
      />
    </div>
  )
}

export default App
