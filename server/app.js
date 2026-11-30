import express from 'express'
import cors from 'cors'
import { initDb, queryAll, queryOne, execute, batch } from './db.js'

const app = express()

app.use(cors())
app.use(express.json())

// Pastikan database siap sebelum setiap request API
app.use('/api', async (_req, res, next) => {
  try {
    await initDb()
    next()
  } catch (err) {
    console.error('DB init error:', err)
    res.status(500).json({ error: 'Gagal menghubungkan ke database' })
  }
})

function getTodayDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
}

function getDateDaysAgoWIB(days) {
  const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d)
}

function getCurrentMonth() {
  return getTodayDate().slice(0, 7)
}

function getNowTimeWIB() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date())
}

async function getDailyLimit() {
  const row = await queryOne("SELECT value FROM settings WHERE key = 'daily_limit'")
  return row ? Number(row.value) : 250000
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'IzzyTracker API' })
})

app.get('/api/dashboard', async (_req, res) => {
  try {
    const month = getCurrentMonth()
    const today = getTodayDate()

    const wallets = await queryAll('SELECT * FROM wallets ORDER BY id ASC')
    const totalBalance = wallets.reduce((sum, w) => sum + Number(w.balance), 0)

    const monthlyStats = await queryOne(
      `SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
       FROM transactions
       WHERE substr(date, 1, 7) = ?`,
      [month]
    )

    const dailySpentRow = await queryOne(
      `SELECT COALESCE(SUM(amount), 0) AS spent
       FROM transactions
       WHERE type = 'expense' AND substr(date, 1, 10) = ?`,
      [today]
    )

    const recentTransactions = await queryAll(
      `SELECT t.*, w.name AS wallet_name, tw.name AS to_wallet_name
       FROM transactions t
       LEFT JOIN wallets w ON t.wallet_id = w.id
       LEFT JOIN wallets tw ON t.to_wallet_id = tw.id
       ORDER BY t.date DESC, t.id DESC
       LIMIT 6`
    )

    const dailyLimit = await getDailyLimit()
    const dailySpent = Number(dailySpentRow?.spent || 0)
    const monthlyIncome = Number(monthlyStats?.income || 0)
    const monthlyExpense = Number(monthlyStats?.expense || 0)
    const netSaving = monthlyIncome - monthlyExpense

    const topCat = await queryOne(
      `SELECT category, SUM(amount) AS total
       FROM transactions
       WHERE type = 'expense' AND substr(date, 1, 7) = ?
       GROUP BY category
       ORDER BY total DESC
       LIMIT 1`,
      [month]
    )

    let aiInsight = 'Catat transaksi pertamamu hari ini untuk mulai memantau arus kas.'
    if (monthlyExpense > 0 && topCat) {
      const savingText =
        netSaving > 0
          ? `Anda berada di jalur aman untuk menabung Rp ${netSaving.toLocaleString('id-ID')} bulan ini!`
          : 'Pengeluaran bulan ini melebihi pemasukan, pertimbangkan mengurangi pos non-esensial.'
      aiInsight = `Pengeluaran terbesar bulan ini ada di kategori ${topCat.category} (Rp ${Number(topCat.total).toLocaleString('id-ID')}). ${savingText}`
    }

    res.json({
      totalBalance,
      monthlyIncome,
      monthlyExpense,
      dailySpent,
      dailyLimit,
      wallets,
      recentTransactions,
      aiInsight,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/transactions', async (req, res) => {
  try {
    const { type, category, wallet_id, month, search } = req.query
    const conditions = []
    const params = []

    if (type && type !== 'all') {
      conditions.push('t.type = ?')
      params.push(type)
    }
    if (category && category !== 'all') {
      conditions.push('t.category = ?')
      params.push(category)
    }
    if (wallet_id) {
      conditions.push('(t.wallet_id = ? OR t.to_wallet_id = ?)')
      params.push(Number(wallet_id), Number(wallet_id))
    }
    if (month) {
      conditions.push('substr(t.date, 1, 7) = ?')
      params.push(month)
    }
    if (search) {
      conditions.push('(LOWER(t.title) LIKE ? OR LOWER(t.category) LIKE ? OR LOWER(t.note) LIKE ?)')
      const q = `%${String(search).toLowerCase()}%`
      params.push(q, q, q)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    const rows = await queryAll(
      `SELECT t.*, w.name AS wallet_name, tw.name AS to_wallet_name
       FROM transactions t
       LEFT JOIN wallets w ON t.wallet_id = w.id
       LEFT JOIN wallets tw ON t.to_wallet_id = tw.id
       ${whereClause}
       ORDER BY t.date DESC, t.id DESC`,
      params
    )

    res.json(rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/transactions', async (req, res) => {
  try {
    const { type, title, category, wallet_id, to_wallet_id, amount, date, note } = req.body

    const numAmount = Number(amount)
    if (!['expense', 'income', 'transfer'].includes(type)) {
      return res.status(400).json({ error: 'Tipe transaksi tidak valid' })
    }
    if (!numAmount || numAmount <= 0) {
      return res.status(400).json({ error: 'Nominal harus lebih dari 0' })
    }
    if (!wallet_id) {
      return res.status(400).json({ error: 'Sumber dana wajib dipilih' })
    }
    if (type === 'transfer' && (!to_wallet_id || Number(wallet_id) === Number(to_wallet_id))) {
      return res.status(400).json({ error: 'Dompet tujuan transfer harus berbeda dari sumber dana' })
    }

    const txTitle = (title && title.trim()) || (type === 'transfer' ? 'Transfer Antar Dompet' : category || 'Transaksi')
    const txCategory = type === 'transfer' ? 'Transfer' : category || 'Lainnya'
    const txDate = date || `${getTodayDate()} ${getNowTimeWIB()}`

    const stmts = [
      {
        sql: `INSERT INTO transactions (type, title, category, wallet_id, to_wallet_id, amount, date, note)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          type,
          txTitle,
          txCategory,
          Number(wallet_id),
          type === 'transfer' ? Number(to_wallet_id) : null,
          numAmount,
          txDate,
          note || '',
        ],
      },
    ]

    if (type === 'expense') {
      stmts.push({
        sql: 'UPDATE wallets SET balance = balance - ? WHERE id = ?',
        args: [numAmount, Number(wallet_id)],
      })
    } else if (type === 'income') {
      stmts.push({
        sql: 'UPDATE wallets SET balance = balance + ? WHERE id = ?',
        args: [numAmount, Number(wallet_id)],
      })
    } else if (type === 'transfer') {
      stmts.push({
        sql: 'UPDATE wallets SET balance = balance - ? WHERE id = ?',
        args: [numAmount, Number(wallet_id)],
      })
      stmts.push({
        sql: 'UPDATE wallets SET balance = balance + ? WHERE id = ?',
        args: [numAmount, Number(to_wallet_id)],
      })
    }

    const results = await batch(stmts)
    const insertedId = Number(results[0].lastInsertRowid)

    const created = await queryOne(
      `SELECT t.*, w.name AS wallet_name, tw.name AS to_wallet_name
       FROM transactions t
       LEFT JOIN wallets w ON t.wallet_id = w.id
       LEFT JOIN wallets tw ON t.to_wallet_id = tw.id
       WHERE t.id = ?`,
      [insertedId]
    )

    res.status(201).json(created)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.patch('/api/transactions/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const oldTx = await queryOne('SELECT * FROM transactions WHERE id = ?', [id])
    if (!oldTx) {
      return res.status(404).json({ error: 'Transaksi tidak ditemukan' })
    }

    const { type, title, category, wallet_id, to_wallet_id, amount, date, note } = req.body
    const numAmount = Number(amount)
    if (!['expense', 'income', 'transfer'].includes(type)) {
      return res.status(400).json({ error: 'Tipe transaksi tidak valid' })
    }
    if (!numAmount || numAmount <= 0) {
      return res.status(400).json({ error: 'Nominal harus lebih dari 0' })
    }
    if (!wallet_id) {
      return res.status(400).json({ error: 'Sumber dana wajib dipilih' })
    }
    if (type === 'transfer' && (!to_wallet_id || Number(wallet_id) === Number(to_wallet_id))) {
      return res.status(400).json({ error: 'Dompet tujuan transfer harus berbeda dari sumber dana' })
    }

    const txTitle = (title && title.trim()) || (type === 'transfer' ? 'Transfer Antar Dompet' : category || 'Transaksi')
    const txCategory = type === 'transfer' ? 'Transfer' : category || 'Lainnya'
    const txDate = date || oldTx.date

    const stmts = []

    // 1. Kembalikan efek saldo transaksi lama
    if (oldTx.type === 'expense') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance + ? WHERE id = ?', args: [oldTx.amount, oldTx.wallet_id] })
    } else if (oldTx.type === 'income') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance - ? WHERE id = ?', args: [oldTx.amount, oldTx.wallet_id] })
    } else if (oldTx.type === 'transfer') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance + ? WHERE id = ?', args: [oldTx.amount, oldTx.wallet_id] })
      if (oldTx.to_wallet_id) {
        stmts.push({ sql: 'UPDATE wallets SET balance = balance - ? WHERE id = ?', args: [oldTx.amount, oldTx.to_wallet_id] })
      }
    }

    // 2. Perbarui data transaksi
    stmts.push({
      sql: `UPDATE transactions
            SET type = ?, title = ?, category = ?, wallet_id = ?, to_wallet_id = ?, amount = ?, date = ?, note = ?
            WHERE id = ?`,
      args: [
        type,
        txTitle,
        txCategory,
        Number(wallet_id),
        type === 'transfer' ? Number(to_wallet_id) : null,
        numAmount,
        txDate,
        note || '',
        id,
      ],
    })

    // 3. Terapkan efek saldo transaksi baru
    if (type === 'expense') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance - ? WHERE id = ?', args: [numAmount, Number(wallet_id)] })
    } else if (type === 'income') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance + ? WHERE id = ?', args: [numAmount, Number(wallet_id)] })
    } else if (type === 'transfer') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance - ? WHERE id = ?', args: [numAmount, Number(wallet_id)] })
      stmts.push({ sql: 'UPDATE wallets SET balance = balance + ? WHERE id = ?', args: [numAmount, Number(to_wallet_id)] })
    }

    await batch(stmts)

    const updated = await queryOne(
      `SELECT t.*, w.name AS wallet_name, tw.name AS to_wallet_name
       FROM transactions t
       LEFT JOIN wallets w ON t.wallet_id = w.id
       LEFT JOIN wallets tw ON t.to_wallet_id = tw.id
       WHERE t.id = ?`,
      [id]
    )
    res.json(updated)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/transactions/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const tx = await queryOne('SELECT * FROM transactions WHERE id = ?', [id])
    if (!tx) {
      return res.status(404).json({ error: 'Transaksi tidak ditemukan' })
    }

    const stmts = []
    if (tx.type === 'expense') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance + ? WHERE id = ?', args: [tx.amount, tx.wallet_id] })
    } else if (tx.type === 'income') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance - ? WHERE id = ?', args: [tx.amount, tx.wallet_id] })
    } else if (tx.type === 'transfer') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance + ? WHERE id = ?', args: [tx.amount, tx.wallet_id] })
      if (tx.to_wallet_id) {
        stmts.push({ sql: 'UPDATE wallets SET balance = balance - ? WHERE id = ?', args: [tx.amount, tx.to_wallet_id] })
      }
    }
    stmts.push({ sql: 'DELETE FROM transactions WHERE id = ?', args: [id] })

    await batch(stmts)
    res.json({ deleted: true, id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/wallets', async (_req, res) => {
  try {
    const wallets = await queryAll('SELECT * FROM wallets ORDER BY id ASC')
    res.json(wallets)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/wallets', async (req, res) => {
  try {
    const { name, type = 'E-Wallet', balance = 0, icon = 'Wallet', color = 'emerald' } = req.body
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Nama dompet wajib diisi' })
    }
    const info = await execute(
      'INSERT INTO wallets (name, type, balance, icon, color) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), type, Number(balance) || 0, icon, color]
    )
    const created = await queryOne('SELECT * FROM wallets WHERE id = ?', [Number(info.lastInsertRowid)])
    res.status(201).json(created)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.patch('/api/transactions/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const oldTx = await queryOne('SELECT * FROM transactions WHERE id = ?', [id])
    if (!oldTx) {
      return res.status(404).json({ error: 'Transaksi tidak ditemukan' })
    }

    const { type, title, category, wallet_id, to_wallet_id, amount, date, note } = req.body
    const numAmount = Number(amount)
    if (!['expense', 'income', 'transfer'].includes(type)) {
      return res.status(400).json({ error: 'Tipe transaksi tidak valid' })
    }
    if (!numAmount || numAmount <= 0) {
      return res.status(400).json({ error: 'Nominal harus lebih dari 0' })
    }
    if (!wallet_id) {
      return res.status(400).json({ error: 'Sumber dana wajib dipilih' })
    }
    if (type === 'transfer' && (!to_wallet_id || Number(wallet_id) === Number(to_wallet_id))) {
      return res.status(400).json({ error: 'Dompet tujuan transfer harus berbeda dari sumber dana' })
    }

    const txTitle = (title && title.trim()) || (type === 'transfer' ? 'Transfer Antar Dompet' : category || 'Transaksi')
    const txCategory = type === 'transfer' ? 'Transfer' : category || 'Lainnya'
    const txDate = date || oldTx.date

    const stmts = []

    // 1. Kembalikan efek saldo transaksi lama
    if (oldTx.type === 'expense') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance + ? WHERE id = ?', args: [oldTx.amount, oldTx.wallet_id] })
    } else if (oldTx.type === 'income') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance - ? WHERE id = ?', args: [oldTx.amount, oldTx.wallet_id] })
    } else if (oldTx.type === 'transfer') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance + ? WHERE id = ?', args: [oldTx.amount, oldTx.wallet_id] })
      if (oldTx.to_wallet_id) {
        stmts.push({ sql: 'UPDATE wallets SET balance = balance - ? WHERE id = ?', args: [oldTx.amount, oldTx.to_wallet_id] })
      }
    }

    // 2. Perbarui data transaksi
    stmts.push({
      sql: `UPDATE transactions
            SET type = ?, title = ?, category = ?, wallet_id = ?, to_wallet_id = ?, amount = ?, date = ?, note = ?
            WHERE id = ?`,
      args: [
        type,
        txTitle,
        txCategory,
        Number(wallet_id),
        type === 'transfer' ? Number(to_wallet_id) : null,
        numAmount,
        txDate,
        note || '',
        id,
      ],
    })

    // 3. Terapkan efek saldo transaksi baru
    if (type === 'expense') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance - ? WHERE id = ?', args: [numAmount, Number(wallet_id)] })
    } else if (type === 'income') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance + ? WHERE id = ?', args: [numAmount, Number(wallet_id)] })
    } else if (type === 'transfer') {
      stmts.push({ sql: 'UPDATE wallets SET balance = balance - ? WHERE id = ?', args: [numAmount, Number(wallet_id)] })
      stmts.push({ sql: 'UPDATE wallets SET balance = balance + ? WHERE id = ?', args: [numAmount, Number(to_wallet_id)] })
    }

    await batch(stmts)

    const updated = await queryOne(
      `SELECT t.*, w.name AS wallet_name, tw.name AS to_wallet_name
       FROM transactions t
       LEFT JOIN wallets w ON t.wallet_id = w.id
       LEFT JOIN wallets tw ON t.to_wallet_id = tw.id
       WHERE t.id = ?`,
      [id]
    )
    res.json(updated)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.patch('/api/wallets/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const existing = await queryOne('SELECT * FROM wallets WHERE id = ?', [id])
    if (!existing) {
      return res.status(404).json({ error: 'Dompet tidak ditemukan' })
    }
    const { name, type, balance, icon, color } = req.body
    await execute('UPDATE wallets SET name = ?, type = ?, balance = ?, icon = ?, color = ? WHERE id = ?', [
      name !== undefined ? String(name).trim() : existing.name,
      type !== undefined ? type : existing.type,
      balance !== undefined ? Number(balance) : existing.balance,
      icon !== undefined ? icon : existing.icon,
      color !== undefined ? color : existing.color,
      id,
    ])
    const updated = await queryOne('SELECT * FROM wallets WHERE id = ?', [id])
    res.json(updated)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/wallets/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const info = await execute('DELETE FROM wallets WHERE id = ?', [id])
    if (info.rowsAffected === 0) {
      return res.status(404).json({ error: 'Dompet tidak ditemukan' })
    }
    res.json({ deleted: true, id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/budgets', async (req, res) => {
  try {
    const month = req.query.month || getCurrentMonth()
    const budgets = await queryAll('SELECT * FROM budgets WHERE month = ? ORDER BY id ASC', [month])

    const spentRows = await queryAll(
      `SELECT category, COALESCE(SUM(amount), 0) AS spent
       FROM transactions
       WHERE type = 'expense' AND substr(date, 1, 7) = ?
       GROUP BY category`,
      [month]
    )

    const spentMap = Object.fromEntries(spentRows.map((r) => [r.category, Number(r.spent)]))

    const enriched = budgets.map((b) => {
      const limitAmt = Number(b.limit_amount)
      const spent = spentMap[b.category] || 0
      return {
        ...b,
        limit_amount: limitAmt,
        spent,
        remaining: limitAmt - spent,
        percentage: limitAmt > 0 ? Math.round((spent / limitAmt) * 1000) / 10 : 0,
      }
    })

    const totalAllocated = enriched.reduce((s, b) => s + b.limit_amount, 0)
    const totalSpent = enriched.reduce((s, b) => s + b.spent, 0)

    res.json({
      month,
      totalAllocated,
      totalSpent,
      totalRemaining: totalAllocated - totalSpent,
      budgets: enriched,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/budgets', async (req, res) => {
  try {
    const { category, limit_amount, month = getCurrentMonth(), color = 'emerald', icon = 'Target' } = req.body
    const limitNum = Number(limit_amount)
    if (!category || !limitNum || limitNum <= 0) {
      return res.status(400).json({ error: 'Kategori dan batas anggaran wajib valid' })
    }

    const existing = await queryOne('SELECT * FROM budgets WHERE category = ? AND month = ?', [category, month])
    if (existing) {
      await execute('UPDATE budgets SET limit_amount = ?, color = ?, icon = ? WHERE id = ?', [
        limitNum,
        color,
        icon,
        existing.id,
      ])
      return res.json(await queryOne('SELECT * FROM budgets WHERE id = ?', [existing.id]))
    }

    const info = await execute(
      'INSERT INTO budgets (category, limit_amount, month, color, icon) VALUES (?, ?, ?, ?, ?)',
      [category, limitNum, month, color, icon]
    )
    res.status(201).json(await queryOne('SELECT * FROM budgets WHERE id = ?', [Number(info.lastInsertRowid)]))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.patch('/api/budgets/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const existing = await queryOne('SELECT * FROM budgets WHERE id = ?', [id])
    if (!existing) {
      return res.status(404).json({ error: 'Anggaran tidak ditemukan' })
    }
    const { limit_amount, category, color, icon } = req.body
    await execute('UPDATE budgets SET category = ?, limit_amount = ?, color = ?, icon = ? WHERE id = ?', [
      category || existing.category,
      limit_amount !== undefined ? Number(limit_amount) : existing.limit_amount,
      color || existing.color,
      icon || existing.icon,
      id,
    ])
    res.json(await queryOne('SELECT * FROM budgets WHERE id = ?', [id]))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/budgets/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const info = await execute('DELETE FROM budgets WHERE id = ?', [id])
    if (info.rowsAffected === 0) {
      return res.status(404).json({ error: 'Anggaran tidak ditemukan' })
    }
    res.json({ deleted: true, id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/analytics', async (req, res) => {
  try {
    const period = req.query.period || 'monthly'
    const month = req.query.month || getCurrentMonth()
    const today = getTodayDate()

    let filteredTx = []
    if (period === 'weekly') {
      const cutoff = getDateDaysAgoWIB(7)
      filteredTx = await queryAll(
        'SELECT * FROM transactions WHERE substr(date, 1, 10) >= ? ORDER BY date DESC',
        [cutoff]
      )
    } else {
      let dateFilter = 'substr(date, 1, 7) = ?'
      let dateParam = month
      if (period === 'daily') {
        dateFilter = 'substr(date, 1, 10) = ?'
        dateParam = today
      } else if (period === 'yearly') {
        dateFilter = 'substr(date, 1, 4) = ?'
        dateParam = month.slice(0, 4)
      }
      filteredTx = await queryAll(
        `SELECT * FROM transactions WHERE ${dateFilter} ORDER BY date DESC`,
        [dateParam]
      )
    }

    const totalIncome = filteredTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + Number(t.amount), 0)
    const totalExpense = filteredTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + Number(t.amount), 0)

    const expenseCatMap = {}
    const incomeCatMap = {}
    for (const tx of filteredTx) {
      const amt = Number(tx.amount)
      if (tx.type === 'expense') {
        expenseCatMap[tx.category] = (expenseCatMap[tx.category] || 0) + amt
      } else if (tx.type === 'income') {
        incomeCatMap[tx.category] = (incomeCatMap[tx.category] || 0) + amt
      }
    }

    const categories = Object.entries(expenseCatMap)
      .map(([category, total]) => ({
        category,
        type: 'expense',
        total,
        percentage: totalExpense > 0 ? Math.round((total / totalExpense) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total)

    const incomeCategories = Object.entries(incomeCatMap)
      .map(([category, total]) => ({
        category,
        type: 'income',
        total,
        percentage: totalIncome > 0 ? Math.round((total / totalIncome) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total)

    const monthTx = await queryAll('SELECT * FROM transactions WHERE substr(date, 1, 7) = ?', [month])

    const weeks = [
      { label: 'W1', income: 0, expense: 0 },
      { label: 'W2', income: 0, expense: 0 },
      { label: 'W3', income: 0, expense: 0 },
      { label: 'W4', income: 0, expense: 0 },
    ]
    for (const tx of monthTx) {
      const day = Number(String(tx.date).slice(8, 10)) || 1
      const weekIdx = Math.min(3, Math.floor((day - 1) / 7))
      const amt = Number(tx.amount)
      if (tx.type === 'income') weeks[weekIdx].income += amt
      if (tx.type === 'expense') weeks[weekIdx].expense += amt
    }

    const highestExpense =
      filteredTx
        .filter((t) => t.type === 'expense')
        .sort((a, b) => Number(b.amount) - Number(a.amount))[0] || null

    const daysDivisor = period === 'daily' ? 1 : period === 'weekly' ? 7 : period === 'yearly' ? 365 : 30
    const dailyAverage = Math.round(totalExpense / daysDivisor)
    const savingsRate =
      totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 1000) / 10 : 0

    let insight = 'Belum ada pengeluaran pada periode ini.'
    if (categories.length > 0) {
      insight = `Kategori ${categories[0].category} menyumbang ${categories[0].percentage}% dari total pengeluaran Anda (${totalExpense.toLocaleString('id-ID')}). ${
        savingsRate >= 20
          ? `Rasio tabungan Anda sehat di angka ${savingsRate}%!`
          : 'Coba tekan pengeluaran non-esensial agar rasio tabungan meningkat.'
      }`
    }

    res.json({
      period,
      month,
      totalIncome,
      totalExpense,
      netCash: totalIncome - totalExpense,
      savingsRate,
      categories,
      incomeCategories,
      weeks,
      highestExpense,
      dailyAverage,
      insight,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.patch('/api/settings/daily-limit', async (req, res) => {
  try {
    const limit = Number(req.body.daily_limit)
    if (!limit || limit <= 0) {
      return res.status(400).json({ error: 'Batas harian harus lebih dari 0' })
    }
    await execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('daily_limit', ?)", [String(limit)])
    res.json({ daily_limit: limit })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/export/csv', async (_req, res) => {
  try {
    const rows = await queryAll(
      `SELECT t.id, t.date, t.type, t.title, t.category, w.name AS wallet, tw.name AS to_wallet, t.amount, t.note
       FROM transactions t
       LEFT JOIN wallets w ON t.wallet_id = w.id
       LEFT JOIN wallets tw ON t.to_wallet_id = tw.id
       ORDER BY t.date DESC`
    )

    const header = 'ID,Tanggal,Tipe,Judul,Kategori,Sumber Dana,Tujuan Transfer,Nominal,Catatan\n'
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`
    const body = rows
      .map((r) =>
        [r.id, r.date, r.type, r.title, r.category, r.wallet, r.to_wallet || '-', r.amount, r.note]
          .map(escapeCsv)
          .join(',')
      )
      .join('\n')

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="izzytracker-transaksi.csv"')
    res.send('\uFEFF' + header + body)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default app
