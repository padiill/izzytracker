import { createClient } from '@libsql/client'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const localDbUrl = pathToFileURL(path.join(__dirname, 'izzytracker.db')).href

const client = createClient({
  url: process.env.TURSO_DATABASE_URL || localDbUrl,
  authToken: process.env.TURSO_AUTH_TOKEN,
})

let initialized = false
let initPromise = null

export async function initDb() {
  if (initialized) return
  if (initPromise) return initPromise

  initPromise = (async () => {
    await client.execute('PRAGMA foreign_keys = ON')

    await client.execute(`
      CREATE TABLE IF NOT EXISTS wallets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'E-Wallet',
        balance INTEGER NOT NULL DEFAULT 0,
        icon TEXT NOT NULL DEFAULT 'Wallet',
        color TEXT NOT NULL DEFAULT 'emerald',
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      )
    `)

    await client.execute(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL CHECK(type IN ('expense', 'income', 'transfer')),
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        wallet_id INTEGER NOT NULL,
        to_wallet_id INTEGER,
        amount INTEGER NOT NULL CHECK(amount > 0),
        date TEXT NOT NULL,
        note TEXT DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE,
        FOREIGN KEY (to_wallet_id) REFERENCES wallets(id) ON DELETE SET NULL
      )
    `)

    await client.execute(`
      CREATE TABLE IF NOT EXISTS budgets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        limit_amount INTEGER NOT NULL CHECK(limit_amount > 0),
        month TEXT NOT NULL,
        color TEXT NOT NULL DEFAULT 'emerald',
        icon TEXT NOT NULL DEFAULT 'Utensils',
        UNIQUE(category, month)
      )
    `)

    await client.execute(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    `)

    const countRes = await client.execute('SELECT COUNT(*) AS count FROM wallets')
    const walletCount = Number(countRes.rows[0]?.count || 0)

    if (walletCount === 0) {
      const now = new Date()
      const pad = (n) => String(n).padStart(2, '0')
      const yearMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
      const todayStr = `${yearMonth}-${pad(now.getDate())}`
      const dayOffset = (daysAgo, time = '12:00') => {
        const d = new Date(now)
        d.setDate(d.getDate() - daysAgo)
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${time}`
      }

      const bca = await client.execute({
        sql: 'INSERT INTO wallets (name, type, balance, icon, color) VALUES (?, ?, ?, ?, ?)',
        args: ['BCA Prioritas', 'Utama', 12200000, 'Landmark', 'blue'],
      })
      const gopay = await client.execute({
        sql: 'INSERT INTO wallets (name, type, balance, icon, color) VALUES (?, ?, ?, ?, ?)',
        args: ['GoPay', 'E-Wallet', 1450000, 'Wallet', 'emerald'],
      })
      const ovo = await client.execute({
        sql: 'INSERT INTO wallets (name, type, balance, icon, color) VALUES (?, ?, ?, ?, ?)',
        args: ['OVO Cash', 'E-Wallet', 800000, 'Smartphone', 'purple'],
      })
      const bibit = await client.execute({
        sql: 'INSERT INTO wallets (name, type, balance, icon, color) VALUES (?, ?, ?, ?, ?)',
        args: ['Bibit Reksadana', 'Tabungan', 4000000, 'PiggyBank', 'amber'],
      })

      const bcaId = Number(bca.lastInsertRowid)
      const gopayId = Number(gopay.lastInsertRowid)
      const ovoId = Number(ovo.lastInsertRowid)
      const bibitId = Number(bibit.lastInsertRowid)

      await client.batch([
        {
          sql: 'INSERT INTO transactions (type, title, category, wallet_id, to_wallet_id, amount, date, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          args: ['expense', 'Kopi Kenangan & Sarapan', 'Makanan', gopayId, null, 38000, `${todayStr} 09:15`, 'Kopi susu gula aren + roti'],
        },
        {
          sql: 'INSERT INTO transactions (type, title, category, wallet_id, to_wallet_id, amount, date, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          args: ['expense', 'Makan Siang Ayam Geprek', 'Makanan', gopayId, null, 75000, `${todayStr} 12:45`, 'Makan siang bareng tim'],
        },
        {
          sql: 'INSERT INTO transactions (type, title, category, wallet_id, to_wallet_id, amount, date, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          args: ['expense', 'Parkir & Tol Kantor', 'Transport', ovoId, null, 32000, `${todayStr} 08:30`, 'Tol dalam kota'],
        },
        {
          sql: 'INSERT INTO transactions (type, title, category, wallet_id, to_wallet_id, amount, date, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          args: ['income', 'Gaji Pokok Bulanan', 'Gaji', bcaId, null, 12500000, dayOffset(1, '17:00'), 'Gaji bulan ini'],
        },
        {
          sql: 'INSERT INTO transactions (type, title, category, wallet_id, to_wallet_id, amount, date, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          args: ['expense', 'Bensin Pertamax Shell', 'Transport', bcaId, null, 150000, dayOffset(1, '14:20'), 'Isi penuh tangki'],
        },
        {
          sql: 'INSERT INTO transactions (type, title, category, wallet_id, to_wallet_id, amount, date, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          args: ['expense', 'Belanja Bulanan Supermarket', 'Belanja', bcaId, null, 620000, dayOffset(3, '19:10'), 'Kebutuhan dapur & rumah'],
        },
        {
          sql: 'INSERT INTO transactions (type, title, category, wallet_id, to_wallet_id, amount, date, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          args: ['expense', 'Langganan Spotify Family', 'Hiburan', gopayId, null, 86900, dayOffset(4, '10:00'), 'Paket bulanan'],
        },
        {
          sql: 'INSERT INTO transactions (type, title, category, wallet_id, to_wallet_id, amount, date, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          args: ['transfer', 'Top Up Tabungan Bibit', 'Transfer', bcaId, bibitId, 1000000, dayOffset(5, '09:00'), 'Investasi rutin bulanan'],
        },
        {
          sql: 'INSERT OR IGNORE INTO budgets (category, limit_amount, month, color, icon) VALUES (?, ?, ?, ?, ?)',
          args: ['Makanan', 2500000, yearMonth, 'rose', 'Utensils'],
        },
        {
          sql: 'INSERT OR IGNORE INTO budgets (category, limit_amount, month, color, icon) VALUES (?, ?, ?, ?, ?)',
          args: ['Belanja', 2000000, yearMonth, 'cyan', 'ShoppingBag'],
        },
        {
          sql: 'INSERT OR IGNORE INTO budgets (category, limit_amount, month, color, icon) VALUES (?, ?, ?, ?, ?)',
          args: ['Transport', 1000000, yearMonth, 'indigo', 'Fuel'],
        },
        {
          sql: 'INSERT OR IGNORE INTO budgets (category, limit_amount, month, color, icon) VALUES (?, ?, ?, ?, ?)',
          args: ['Hiburan', 1500000, yearMonth, 'emerald', 'Gamepad2'],
        },
        {
          sql: 'INSERT OR IGNORE INTO budgets (category, limit_amount, month, color, icon) VALUES (?, ?, ?, ?, ?)',
          args: ['Tagihan', 1000000, yearMonth, 'amber', 'Zap'],
        },
        {
          sql: 'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
          args: ['daily_limit', '250000'],
        },
      ])
    }

    initialized = true
  })()

  return initPromise
}

export async function queryAll(sql, args = []) {
  const res = await client.execute({ sql, args })
  return res.rows
}

export async function queryOne(sql, args = []) {
  const res = await client.execute({ sql, args })
  return res.rows[0] || null
}

export async function execute(sql, args = []) {
  return client.execute({ sql, args })
}

export async function batch(statements) {
  return client.batch(statements)
}

export default client
