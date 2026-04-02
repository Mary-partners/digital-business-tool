import { useState, useMemo } from 'react'
import { ArrowDownCircle, ArrowUpCircle, Trash2, BarChart3, Share2, AlertTriangle, Package } from 'lucide-react'
import { useStorage, formatKES, formatDate, getWeekStart, getMonthStart } from './useStorage'
import { trackTransaction } from './analytics'

const PRODUCT_CATEGORIES = [
  'Food items', 'Drinks', 'Clothes/Shoes', 'Beauty products', 'Electronics',
  'Household goods', 'Farm produce', 'Cooked food', 'Services', 'Other'
]

const EXPENSE_CATEGORIES = [
  'Stock/Goods', 'Transport', 'Rent/Space', 'Phone/Airtime',
  'Packaging', 'Waste/Damage', 'Workers/Help', 'Other'
]

export default function Finances() {
  const [records, setRecords] = useStorage('bizcash_records', [])
  const [stock, setStock] = useStorage('bizcash_stock', [])
  const [showAdd, setShowAdd] = useState(false)
  const [showStock, setShowStock] = useState(false)
  const [type, setType] = useState('income')
  const [period, setPeriod] = useState('week')
  const [showReport, setShowReport] = useState(false)
  const [tab, setTab] = useState('money')

  const filtered = useMemo(() => {
    const cutoff = period === 'week' ? getWeekStart() : getMonthStart()
    return records.filter(r => r.date >= cutoff)
  }, [records, period])

  const totals = useMemo(() => {
    const income = filtered.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0)
    const expense = filtered.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
    return { income, expense, profit: income - expense }
  }, [filtered])

  const margin = useMemo(() => {
    return totals.income > 0 ? Math.round((totals.profit / totals.income) * 100) : 0
  }, [totals])

  const dailyAvg = useMemo(() => {
    const days = period === 'week' ? 7 : 30
    return Math.round(totals.profit / days)
  }, [totals, period])

  const waste = useMemo(() => {
    return filtered.filter(r => r.type === 'expense' && r.category === 'Waste/Damage').reduce((s, r) => s + r.amount, 0)
  }, [filtered])

  const productBreakdown = useMemo(() => {
    const map = {}
    filtered.filter(r => r.type === 'income').forEach(r => { map[r.category] = (map[r.category] || 0) + r.amount })
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [filtered])

  const expenseBreakdown = useMemo(() => {
    const map = {}
    filtered.filter(r => r.type === 'expense').forEach(r => { map[r.category] = (map[r.category] || 0) + r.amount })
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [filtered])

  const shareSummary = () => {
    const user = JSON.parse(localStorage.getItem('digithrive_user') || '{}')
    const periodLabel = period === 'week' ? 'This Week' : 'This Month'
    let text = `*${user.business || 'My Business'} — Money Report*\n${periodLabel}\n\n`
    text += `Money In: ${formatKES(totals.income)}\nMoney Out: ${formatKES(totals.expense)}\n`
    text += `${totals.profit >= 0 ? 'Profit' : 'Loss'}: ${formatKES(totals.profit)}\nMargin: ${margin}%\n`
    if (productBreakdown.length > 0) {
      text += `\n*Top products:*\n`
      productBreakdown.slice(0, 3).forEach(([cat, amt]) => { text += `- ${cat}: ${formatKES(amt)}\n` })
    }
    if (waste > 0) text += `\nWaste/Damage: ${formatKES(waste)}\n`
    text += `\nDaily avg profit: ${formatKES(dailyAvg)}`
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
  }

  const handleAdd = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const record = { id: Date.now(), type, amount: Number(fd.get('amount')), category: fd.get('category'), note: fd.get('note') || '', date: new Date().toISOString() }
    setRecords([record, ...records])
    trackTransaction(type, record.amount, record.category)
    setShowAdd(false)
  }

  const handleStock = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const item = {
      id: Date.now(),
      name: fd.get('name'),
      bought: Number(fd.get('bought')),
      buyPrice: Number(fd.get('buyPrice')),
      sold: 0,
      sellPrice: Number(fd.get('sellPrice') || 0),
      date: new Date().toISOString(),
    }
    setStock([item, ...stock])
    setShowStock(false)
  }

  const sellStock = (id, qty) => {
    setStock(stock.map(s => s.id === id ? { ...s, sold: Math.min(s.sold + qty, s.bought) } : s))
  }

  return (
    <div>
      <div className="tool-header">
        <h1 style={{ color: 'var(--navy)' }}>Money Tracker</h1>
        <p>See how much you make. See how much you keep.</p>
      </div>

      {records.length === 0 && (
        <div className="card" style={{ background: 'var(--navy-bg)', borderLeft: '4px solid var(--navy)', marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--navy)', marginBottom: 8 }}>How to use this</h3>
          <div style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.8 }}>
            <p style={{ marginBottom: 8 }}>This tool answers: <strong>"Am I making a profit?"</strong></p>
            <ol style={{ paddingLeft: 18, margin: 0 }}>
              <li><strong>Every time you sell</strong> — tap "Money In"</li>
              <li><strong>Every time you spend on business</strong> — tap "Money Out"</li>
              <li><strong>Check your profit</strong> — it updates right away</li>
              <li><strong>Share your report</strong> — send on WhatsApp to anyone</li>
            </ol>
          </div>
        </div>
      )}

      <div className="tab-row">
        <button className={`tab-btn ${tab === 'money' ? 'active' : ''}`} onClick={() => setTab('money')}>Money</button>
        <button className={`tab-btn ${tab === 'stock' ? 'active' : ''}`} onClick={() => setTab('stock')}>Stock</button>
      </div>

      {tab === 'money' && (
        <>
          <div className="tab-row">
            <button className={`tab-btn ${period === 'week' ? 'active' : ''}`} onClick={() => setPeriod('week')}>This Week</button>
            <button className={`tab-btn ${period === 'month' ? 'active' : ''}`} onClick={() => setPeriod('month')}>This Month</button>
          </div>

          <div className="stat-row">
            <div className="stat-box" style={{ background: 'var(--green-light)' }}>
              <div className="label" style={{ color: 'var(--green)' }}>Money In</div>
              <div className="value" style={{ color: 'var(--green)' }}>{formatKES(totals.income)}</div>
            </div>
            <div className="stat-box" style={{ background: 'var(--red-light)' }}>
              <div className="label" style={{ color: 'var(--red)' }}>Money Out</div>
              <div className="value" style={{ color: 'var(--red)' }}>{formatKES(totals.expense)}</div>
            </div>
          </div>

          <div className="card" style={{ background: totals.profit >= 0 ? 'var(--green-bg)' : 'var(--red-light)', borderColor: totals.profit >= 0 ? 'var(--green)' : 'var(--red)', textAlign: 'center' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: totals.profit >= 0 ? 'var(--green)' : 'var(--red)' }}>
              {totals.profit >= 0 ? 'YOUR PROFIT' : 'YOUR LOSS'}
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: totals.profit >= 0 ? 'var(--green)' : 'var(--red)' }}>
              {formatKES(totals.profit)}
            </div>
            {totals.income > 0 && (
              <div style={{ fontSize: 12, color: 'var(--gray-600)', marginTop: 4 }}>
                Margin: {margin}% — For every KES 100 you get, you keep KES {margin}
              </div>
            )}
            {dailyAvg !== 0 && (
              <div style={{ fontSize: 12, color: 'var(--gray-600)', marginTop: 2 }}>
                Daily average: {formatKES(dailyAvg)}
              </div>
            )}
          </div>

          {waste > 0 && (
            <div className="card" style={{ background: '#FFF8E1', borderLeft: '4px solid #F9A825', display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={20} color="#F9A825" />
              <div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>Waste this {period}: {formatKES(waste)}</div>
                <div style={{ fontSize: 12, color: 'var(--gray-600)' }}>
                  {totals.income > 0 ? `${Math.round((waste / totals.income) * 100)}% of income lost to waste.` : ''}
                  {waste > totals.income * 0.05 && ' Try buying less or selling faster.'}
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <button className="btn btn-green" style={{ flex: 1 }} onClick={() => { setType('income'); setShowAdd(true) }}>
              <ArrowDownCircle size={18} /> Money In
            </button>
            <button className="btn" style={{ flex: 1, background: 'var(--red)', color: 'white' }} onClick={() => { setType('expense'); setShowAdd(true) }}>
              <ArrowUpCircle size={18} /> Money Out
            </button>
          </div>

          {filtered.length > 0 && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowReport(true)}>
                <BarChart3 size={16} /> Report
              </button>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={shareSummary}>
                <Share2 size={16} /> Share WhatsApp
              </button>
            </div>
          )}

          <div className="card">
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Recent Transactions</h3>
            {filtered.length === 0 ? (
              <div className="empty-state"><p>No records yet. Tap "Money In" or "Money Out" to start.</p></div>
            ) : filtered.slice(0, 15).map(r => (
              <div className="list-item" key={r.id}>
                <div className="left">
                  <div className="primary">{r.category}</div>
                  <div className="secondary">{r.note && `${r.note} · `}{formatDate(r.date)}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className={`amount ${r.type}`}>{r.type === 'income' ? '+' : '-'}{formatKES(r.amount)}</span>
                  <button onClick={() => setRecords(records.filter(x => x.id !== r.id))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)' }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'stock' && (
        <>
          <div className="card" style={{ background: 'var(--navy-bg)', borderLeft: '4px solid var(--navy)', marginBottom: 12 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>Stock Tracker</h3>
            <p style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.6 }}>
              Write down what you buy for your business. When you sell, tap "Sold". See what is left and how much profit you made on each item.
            </p>
          </div>

          <button className="btn btn-primary" style={{ marginBottom: 12 }} onClick={() => setShowStock(true)}>
            <Package size={18} /> Add Stock
          </button>

          {stock.length === 0 ? (
            <div className="card">
              <div className="empty-state"><p>No stock yet. Tap "Add Stock" to track what you buy and sell.</p></div>
            </div>
          ) : stock.map(item => {
            const remaining = item.bought - item.sold
            const profitPerItem = item.sellPrice > 0 ? item.sellPrice - (item.buyPrice / item.bought) : 0
            const totalProfit = item.sold * profitPerItem
            return (
              <div className="card" key={item.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{item.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--gray-600)', marginTop: 2 }}>
                      Bought {item.bought} for {formatKES(item.buyPrice)}
                      {item.sellPrice > 0 && ` · Sell at ${formatKES(item.sellPrice)} each`}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 18, fontWeight: 700, color: remaining > 0 ? 'var(--navy)' : 'var(--gray-400)' }}>
                      {remaining} left
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--gray-500)' }}>of {item.bought}</div>
                  </div>
                </div>
                <div className="progress-bar" style={{ marginTop: 8 }}>
                  <div className="progress-fill" style={{ width: `${(item.sold / item.bought) * 100}%`, background: 'var(--green)' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12, color: 'var(--gray-600)' }}>
                  <span>Sold: {item.sold}</span>
                  {totalProfit > 0 && <span style={{ color: 'var(--green)', fontWeight: 700 }}>Profit: {formatKES(Math.round(totalProfit))}</span>}
                </div>
                {remaining > 0 && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    <button className="btn btn-green" style={{ flex: 1, padding: '8px 12px', fontSize: 13 }} onClick={() => sellStock(item.id, 1)}>Sold 1</button>
                    <button className="btn btn-outline" style={{ flex: 1, padding: '8px 12px', fontSize: 13 }} onClick={() => sellStock(item.id, 5)}>Sold 5</button>
                    <button className="btn btn-outline" style={{ flex: 1, padding: '8px 12px', fontSize: 13 }} onClick={() => sellStock(item.id, remaining)}>Sold All</button>
                  </div>
                )}
              </div>
            )
          })}
        </>
      )}

      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{type === 'income' ? 'Money In (Sale)' : 'Money Out (Expense)'}</h2>
            <form onSubmit={handleAdd}>
              <div className="form-group">
                <label>How much? (KES)</label>
                <input name="amount" type="number" required placeholder="e.g. 500" min="1" autoFocus />
              </div>
              <div className="form-group">
                <label>{type === 'income' ? 'What did you sell?' : 'What did you spend on?'}</label>
                <select name="category" required>
                  <option value="">Pick one</option>
                  {(type === 'income' ? PRODUCT_CATEGORIES : EXPENSE_CATEGORIES).map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Note (optional)</label>
                <input name="note" placeholder="e.g. 10 pieces to Joyce" />
              </div>
              <button type="submit" className={`btn ${type === 'income' ? 'btn-green' : ''}`} style={type === 'expense' ? { background: 'var(--red)', color: 'white' } : {}}>Save</button>
            </form>
          </div>
        </div>
      )}

      {showStock && (
        <div className="modal-overlay" onClick={() => setShowStock(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Add Stock</h2>
            <form onSubmit={handleStock}>
              <div className="form-group">
                <label>What did you buy?</label>
                <input name="name" required placeholder="e.g. Tomatoes, T-shirts, Phone cases" autoFocus />
              </div>
              <div className="form-group">
                <label>How many?</label>
                <input name="bought" type="number" required placeholder="e.g. 10" min="1" />
              </div>
              <div className="form-group">
                <label>Total cost (KES)</label>
                <input name="buyPrice" type="number" required placeholder="e.g. 2000" min="1" />
              </div>
              <div className="form-group">
                <label>Sell price per item (KES) — optional</label>
                <input name="sellPrice" type="number" placeholder="e.g. 300" min="0" />
              </div>
              <button type="submit" className="btn btn-primary">Save Stock</button>
            </form>
          </div>
        </div>
      )}

      {showReport && (
        <div className="modal-overlay" onClick={() => setShowReport(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Report — {period === 'week' ? 'This Week' : 'This Month'}</h2>
            {productBreakdown.length > 0 && (
              <>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--green)', marginBottom: 8 }}>Money In by Product</h3>
                {productBreakdown.map(([cat, amount]) => (
                  <div key={cat} style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                      <span>{cat}</span><span style={{ fontWeight: 700, color: 'var(--green)' }}>{formatKES(amount)}</span>
                    </div>
                    <div className="progress-bar"><div className="progress-fill" style={{ width: `${(amount / totals.income) * 100}%`, background: 'var(--green)' }} /></div>
                  </div>
                ))}
              </>
            )}
            {expenseBreakdown.length > 0 && (
              <>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--red)', margin: '16px 0 8px' }}>Money Out by Type</h3>
                {expenseBreakdown.map(([cat, amount]) => (
                  <div key={cat} style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                      <span>{cat}</span><span style={{ fontWeight: 700, color: 'var(--red)' }}>{formatKES(amount)}</span>
                    </div>
                    <div className="progress-bar"><div className="progress-fill" style={{ width: `${(amount / totals.expense) * 100}%`, background: 'var(--red)' }} /></div>
                  </div>
                ))}
              </>
            )}
            {totals.income > 0 && (
              <div className="card" style={{ background: 'var(--green-bg)', marginTop: 16, textAlign: 'center' }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>Break-even</div>
                <div style={{ fontSize: 13, color: 'var(--gray-600)', marginTop: 4 }}>
                  You need at least <strong>{formatKES(totals.expense)}</strong> to cover costs.
                  {totals.profit > 0 ? ` You are ${formatKES(totals.profit)} above.` : ` You are ${formatKES(Math.abs(totals.profit))} below.`}
                </div>
              </div>
            )}
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => { setShowReport(false); shareSummary() }}>
              <Share2 size={16} /> Share on WhatsApp
            </button>
            <button className="btn btn-outline" style={{ marginTop: 8 }} onClick={() => setShowReport(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  )
}
