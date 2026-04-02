import { useState, useMemo } from 'react'
import { Check, Building2, ChevronRight, Calculator, Shield } from 'lucide-react'
import { useStorage, formatKES } from './useStorage'
import { trackChecklistItem, trackFSPViewed } from './analytics'

const CHECKLIST = [
  { id: 'mobile_money', title: 'Set up a business mobile money account', desc: 'Separate business money from personal money', category: 'payments' },
  { id: 'records_week', title: 'Track money in and out for 1 week', desc: 'Use Money Tracker to write down every sale and expense', category: 'records' },
  { id: 'records_month', title: 'Track money for 1 full month', desc: 'A full month of records shows your business pattern', category: 'records' },
  { id: 'profit_know', title: 'Know your profit', desc: 'Can you say how much profit you made last week?', category: 'records' },
  { id: 'customers_5', title: 'Save at least 5 customers', desc: 'Use My Customers to build a buyer list', category: 'customers' },
  { id: 'customers_repeat', title: 'Have 3 or more repeat customers', desc: 'Buyers who came back more than once', category: 'customers' },
  { id: 'savings', title: 'Save money regularly', desc: 'Even a small amount each week builds your profile', category: 'savings' },
  { id: 'breakeven', title: 'Know your break-even point', desc: 'The minimum you need to sell to cover all costs', category: 'records' },
  { id: 'statement', title: 'Get your mobile money statement', desc: 'Download or request your transaction history', category: 'payments' },
  { id: 'stock_track', title: 'Track your stock for 1 week', desc: 'Know what you bought, sold, and what is left', category: 'records' },
]

const FSP_LIST = [
  { name: 'M-Shwari (Kenya)', desc: 'Save and borrow through M-PESA.', type: 'Savings + Loans', contact: 'M-PESA > Loans and Savings' },
  { name: 'MTN MoMo Loans (Ghana, Uganda)', desc: 'Borrow through MTN Mobile Money.', type: 'Mobile Loans', contact: 'MTN MoMo app' },
  { name: 'Tala', desc: 'Instant loans on your phone. Available across Africa.', type: 'Mobile Loans', contact: 'Download Tala app' },
  { name: 'Branch', desc: 'Quick loans with low interest. Build credit over time.', type: 'Mobile Loans', contact: 'Download Branch app' },
  { name: 'FINCA (Multiple countries)', desc: 'Small business loans for entrepreneurs.', type: 'Microfinance', contact: 'Visit local FINCA office' },
  { name: 'Kiva', desc: 'Interest-free crowdfunded loans for small businesses.', type: 'Crowdfunded Loans', contact: 'Apply at kiva.org' },
  { name: 'Local Microfinance', desc: 'Your nearest microfinance bank or SACCO.', type: 'Microfinance', contact: 'Visit your local branch' },
  { name: 'Savings Group / Table Banking', desc: 'Save together with people you trust. Take turns borrowing.', type: 'Group Savings', contact: 'Ask in your community' },
]

const categories = [
  { key: 'payments', label: 'Mobile Money', icon: '1' },
  { key: 'records', label: 'Business Records', icon: '2' },
  { key: 'customers', label: 'Customer Base', icon: '3' },
  { key: 'savings', label: 'Savings', icon: '4' },
]

export default function LoanReady() {
  const [completed, setCompleted] = useStorage('pesa_checklist', [])
  const [tab, setTab] = useState('score')
  const [expandedFSP, setExpandedFSP] = useState(null)
  const [loanAmt, setLoanAmt] = useState('')
  const [loanRate, setLoanRate] = useState('1.5')
  const [loanMonths, setLoanMonths] = useState('6')

  const score = useMemo(() => Math.round((completed.length / CHECKLIST.length) * 100), [completed])

  const level = useMemo(() => {
    if (score >= 80) return { name: 'Ready', color: 'var(--green)', bg: 'var(--green-light)', msg: 'You can approach a lender with confidence!' }
    if (score >= 50) return { name: 'Building', color: 'var(--amber)', bg: 'var(--amber-light)', msg: 'Good progress. Keep going!' }
    return { name: 'Getting Started', color: 'var(--blue)', bg: 'var(--blue-light)', msg: 'Start with the first steps below.' }
  }, [score])

  const toggleCheck = (id) => {
    const willComplete = !completed.includes(id)
    setCompleted(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
    trackChecklistItem(id, willComplete)
  }

  const monthlyPayment = useMemo(() => {
    if (!loanAmt || !loanRate || !loanMonths) return null
    const P = Number(loanAmt)
    const r = Number(loanRate) / 100
    const n = Number(loanMonths)
    return Math.round((P * (1 + r * n)) / n)
  }, [loanAmt, loanRate, loanMonths])

  const assessment = useMemo(() => {
    const records = JSON.parse(localStorage.getItem('bizcash_records') || '[]')
    const customers = JSON.parse(localStorage.getItem('soko_customers') || '[]')
    const weeksTracked = new Set(records.map(r => {
      const d = new Date(r.date)
      return `${d.getFullYear()}-W${Math.ceil(d.getDate() / 7)}`
    })).size
    const totalIncome = records.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0)
    const totalExpense = records.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
    const profit = totalIncome - totalExpense
    const margin = totalIncome > 0 ? Math.round((profit / totalIncome) * 100) : 0

    // Income consistency score (0-100)
    const dailyIncomes = {}
    records.filter(r => r.type === 'income').forEach(r => {
      const day = r.date.split('T')[0]
      dailyIncomes[day] = (dailyIncomes[day] || 0) + r.amount
    })
    const days = Object.values(dailyIncomes)
    const avgDaily = days.length > 0 ? days.reduce((a, b) => a + b, 0) / days.length : 0
    const variance = days.length > 1 ? days.reduce((s, d) => s + Math.pow(d - avgDaily, 2), 0) / days.length : 0
    const consistency = days.length > 0 ? Math.max(0, Math.min(100, Math.round(100 - (Math.sqrt(variance) / avgDaily) * 30))) : 0

    // Business stability index
    const stability = Math.min(100, Math.round(
      (weeksTracked >= 4 ? 30 : weeksTracked * 7.5) +
      (margin > 20 ? 25 : margin > 0 ? 15 : 0) +
      (customers.length >= 5 ? 20 : customers.length * 4) +
      (consistency > 50 ? 25 : consistency / 2)
    ))

    // Safe loan amount
    const safeLoan = profit > 0 ? Math.round(profit * 3) : 0

    return { weeksTracked, totalIncome, totalExpense, profit, margin, customers: customers.length, consistency, stability, avgDaily: Math.round(avgDaily), safeLoan }
  }, [])

  return (
    <div>
      <div className="tool-header">
        <h1 style={{ color: 'var(--blue)' }}>Credit Score</h1>
        <p>Build proof. Get ready for loans.</p>
      </div>

      {completed.length === 0 && (
        <div className="card" style={{ background: 'var(--blue-light)', borderLeft: '4px solid var(--blue)', marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--blue)', marginBottom: 8 }}>How to use this</h3>
          <div style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.8 }}>
            <p style={{ marginBottom: 8 }}>This tool answers: <strong>"Am I ready for a loan?"</strong></p>
            <ol style={{ paddingLeft: 18, margin: 0 }}>
              <li><strong>Complete the checklist</strong> — each step builds your credit profile</li>
              <li><strong>Check your scores</strong> — see how lenders would view your business</li>
              <li><strong>Use the calculator</strong> — know what you'd pay back before borrowing</li>
              <li><strong>Find lenders</strong> — see who lends to small businesses</li>
            </ol>
          </div>
        </div>
      )}

      {/* Score Card */}
      <div className="card" style={{ background: level.bg, borderColor: level.color, textAlign: 'center' }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: level.color, textTransform: 'uppercase' }}>Credit Readiness</div>
        <div style={{ fontSize: 48, fontWeight: 700, color: level.color, lineHeight: 1.1 }}>{score}%</div>
        <div className="progress-bar" style={{ margin: '12px 0 8px' }}>
          <div className="progress-fill" style={{ width: `${score}%`, background: level.color }} />
        </div>
        <div style={{ fontSize: 14, color: level.color, fontWeight: 600, marginTop: 8 }}>{level.name} — {level.msg}</div>
        <div style={{ fontSize: 12, color: 'var(--gray-600)', marginTop: 4 }}>{completed.length} of {CHECKLIST.length} steps done</div>
      </div>

      <div className="tab-row">
        <button className={`tab-btn ${tab === 'score' ? 'active' : ''}`} onClick={() => setTab('score')}>Checklist</button>
        <button className={`tab-btn ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>My Profile</button>
        <button className={`tab-btn ${tab === 'calculator' ? 'active' : ''}`} onClick={() => setTab('calculator')}>Calculator</button>
        <button className={`tab-btn ${tab === 'fsp' ? 'active' : ''}`} onClick={() => setTab('fsp')}>Lenders</button>
      </div>

      {tab === 'score' && (
        <>
          {categories.map(cat => {
            const items = CHECKLIST.filter(c => c.category === cat.key)
            const done = items.filter(c => completed.includes(c.id)).length
            return (
              <div key={cat.key} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700 }}>{cat.label}</h3>
                  <span style={{ fontSize: 12, color: 'var(--gray-500)' }}>{done}/{items.length}</span>
                </div>
                {items.map(item => (
                  <div className="checklist-item" key={item.id}>
                    <div className={`check-circle ${completed.includes(item.id) ? 'done' : ''}`} onClick={() => toggleCheck(item.id)}>
                      {completed.includes(item.id) && <Check size={14} />}
                    </div>
                    <div className="text" onClick={() => toggleCheck(item.id)} style={{ cursor: 'pointer' }}>
                      <h4 style={{ textDecoration: completed.includes(item.id) ? 'line-through' : 'none', opacity: completed.includes(item.id) ? 0.6 : 1 }}>{item.title}</h4>
                      <p>{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            )
          })}
        </>
      )}

      {tab === 'profile' && (
        <>
          <div className="card" style={{ background: 'var(--blue-light)', marginBottom: 12 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--blue)', marginBottom: 8 }}>
              <Building2 size={14} /> Your Business Profile
            </h3>
            <p style={{ fontSize: 12, color: 'var(--gray-600)', marginBottom: 8 }}>
              This is what a lender would see. The more you use Money Tracker and My Customers, the stronger this gets.
            </p>
            {assessment.weeksTracked === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--gray-600)' }}>Start using Money Tracker to build your profile.</p>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.8 }}>
                <div>Weeks tracked: <strong>{assessment.weeksTracked}</strong></div>
                <div>Total income: <strong>{formatKES(assessment.totalIncome)}</strong></div>
                <div>Total expenses: <strong>{formatKES(assessment.totalExpense)}</strong></div>
                <div>Profit: <strong style={{ color: assessment.profit >= 0 ? 'var(--green)' : 'var(--red)' }}>{formatKES(assessment.profit)}</strong></div>
                <div>Margin: <strong>{assessment.margin}%</strong></div>
                <div>Customers saved: <strong>{assessment.customers}</strong></div>
                <div>Average daily income: <strong>{formatKES(assessment.avgDaily)}</strong></div>
              </div>
            )}
          </div>

          {/* Scoring cards */}
          <div className="stat-row">
            <div className="stat-box" style={{ background: 'var(--navy-bg)' }}>
              <div className="label" style={{ color: 'var(--navy)' }}>Consistency</div>
              <div className="value" style={{ color: 'var(--navy)', fontSize: 28 }}>{assessment.consistency}%</div>
              <div style={{ fontSize: 10, color: 'var(--gray-500)', marginTop: 2 }}>How steady is your income?</div>
            </div>
            <div className="stat-box" style={{ background: 'var(--blue-light)' }}>
              <div className="label" style={{ color: 'var(--blue)' }}>Stability</div>
              <div className="value" style={{ color: 'var(--blue)', fontSize: 28 }}>{assessment.stability}%</div>
              <div style={{ fontSize: 10, color: 'var(--gray-500)', marginTop: 2 }}>How strong is your business?</div>
            </div>
          </div>

          {assessment.safeLoan > 0 && (
            <div className="card" style={{ background: 'var(--green-light)', borderLeft: '4px solid var(--green)', textAlign: 'center' }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--green)' }}>You could safely borrow up to</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--green)' }}>{formatKES(assessment.safeLoan)}</div>
              <div style={{ fontSize: 11, color: 'var(--gray-600)', marginTop: 4 }}>Based on 3 months of your profit</div>
            </div>
          )}

          {assessment.weeksTracked > 0 && assessment.profit <= 0 && (
            <div className="card" style={{ background: 'var(--red-light)', borderLeft: '4px solid var(--red)' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--red)' }}>Not ready to borrow yet</div>
              <div style={{ fontSize: 12, color: 'var(--gray-700)', marginTop: 4 }}>
                Your expenses are higher than your income. Focus on making a profit first, then borrowing will be safer.
              </div>
            </div>
          )}
        </>
      )}

      {tab === 'calculator' && (
        <div>
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
              <Calculator size={16} /> Loan Calculator
            </h3>
            <p style={{ fontSize: 13, color: 'var(--gray-600)', marginBottom: 16 }}>
              See exactly what you would pay back. No surprises.
            </p>
            <div className="form-group">
              <label>How much do you want to borrow? (KES)</label>
              <input type="number" value={loanAmt} onChange={e => setLoanAmt(e.target.value)} placeholder="e.g. 10000" />
            </div>
            <div className="form-group">
              <label>Monthly interest (%)</label>
              <select value={loanRate} onChange={e => setLoanRate(e.target.value)}>
                <option value="1">1% (Low — mobile money loans)</option>
                <option value="1.5">1.5% (Medium — microfinance)</option>
                <option value="2">2% (Standard — most lenders)</option>
                <option value="3">3% (High — emergency lenders)</option>
              </select>
            </div>
            <div className="form-group">
              <label>How long to pay back?</label>
              <select value={loanMonths} onChange={e => setLoanMonths(e.target.value)}>
                <option value="3">3 months</option>
                <option value="6">6 months</option>
                <option value="12">12 months</option>
              </select>
            </div>

            {monthlyPayment && loanAmt && (
              <div className="card" style={{ background: 'var(--blue-light)', textAlign: 'center', marginTop: 12 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--blue)' }}>You pay every month</div>
                <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--blue)' }}>{formatKES(monthlyPayment)}</div>
                <div style={{ fontSize: 12, color: 'var(--gray-600)', marginTop: 8, lineHeight: 1.6 }}>
                  Borrow {formatKES(Number(loanAmt))} — pay back {formatKES(monthlyPayment * Number(loanMonths))} total in {loanMonths} months.
                  <br />Extra cost: {formatKES(monthlyPayment * Number(loanMonths) - Number(loanAmt))}.
                </div>
                {assessment.profit > 0 && (
                  <div style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: monthlyPayment < assessment.profit ? 'var(--green)' : 'var(--red)' }}>
                    {monthlyPayment < assessment.profit
                      ? `Your profit (${formatKES(assessment.profit)}) can cover this.`
                      : `Warning: Your profit (${formatKES(assessment.profit)}) may not cover this.`
                    }
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'fsp' && (
        <>
          <div className="card" style={{ background: '#FFF8E1', marginBottom: 12 }}>
            <div style={{ fontSize: 13, color: 'var(--gray-700)' }}>
              <strong>Build your records first, then approach a lender.</strong> The higher your score, the better your chances.
            </div>
          </div>
          {FSP_LIST.map((fsp, i) => (
            <div className="card" key={i} onClick={() => { setExpandedFSP(expandedFSP === fsp.name ? null : fsp.name); trackFSPViewed(fsp.name) }} style={{ cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{fsp.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--gray-600)', marginTop: 2 }}>{fsp.desc}</div>
                </div>
                <ChevronRight size={16} color="var(--gray-400)" style={{ transform: expandedFSP === fsp.name ? 'rotate(90deg)' : 'none', transition: '0.2s' }} />
              </div>
              {expandedFSP === fsp.name && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--gray-200)', fontSize: 13 }}>
                  <div><strong>Type:</strong> {fsp.type}</div>
                  <div style={{ marginTop: 4 }}><strong>How to reach:</strong> {fsp.contact}</div>
                </div>
              )}
            </div>
          ))}
        </>
      )}
    </div>
  )
}
