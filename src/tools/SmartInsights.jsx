import { useMemo } from 'react'
import { Lightbulb, TrendingUp, TrendingDown, AlertTriangle, Award, ShoppingBag, Package } from 'lucide-react'
import { formatKES } from './useStorage'

export default function SmartInsights() {
  const insights = useMemo(() => {
    const records = JSON.parse(localStorage.getItem('bizcash_records') || '[]')
    const customers = JSON.parse(localStorage.getItem('soko_customers') || '[]')
    const sales = JSON.parse(localStorage.getItem('soko_sales') || '[]')
    const stock = JSON.parse(localStorage.getItem('bizcash_stock') || '[]')
    const tips = []

    if (records.length === 0 && customers.length === 0) return tips

    const now = new Date()
    const today = now.toISOString().split('T')[0]
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString()
    const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString()

    // Today's income vs expense
    const todayRecords = records.filter(r => r.date.startsWith(today))
    const todayIn = todayRecords.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0)
    const todayOut = todayRecords.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0)

    if (todayIn > 0 && todayOut > todayIn) {
      tips.push({ type: 'warning', icon: AlertTriangle, color: '#D32F2F', title: 'You spent more than you earned today', detail: `Money in: ${formatKES(todayIn)} · Money out: ${formatKES(todayOut)}. Try to sell more or cut costs.` })
    } else if (todayIn > 0 && todayIn > todayOut) {
      tips.push({ type: 'good', icon: TrendingUp, color: '#2E7D32', title: `Good day so far — ${formatKES(todayIn - todayOut)} profit`, detail: `Money in: ${formatKES(todayIn)} · Money out: ${formatKES(todayOut)}` })
    }

    // Weekly trends
    const weekRecords = records.filter(r => r.date >= weekAgo)
    const weekIn = weekRecords.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0)
    const weekOut = weekRecords.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
    const weekProfit = weekIn - weekOut

    if (weekIn > 0) {
      const margin = Math.round((weekProfit / weekIn) * 100)
      if (margin < 10 && margin >= 0) {
        tips.push({ type: 'warning', icon: AlertTriangle, color: '#F9A825', title: `Your profit margin is only ${margin}%`, detail: `This week: ${formatKES(weekIn)} in, ${formatKES(weekOut)} out. Try to reduce costs or raise prices.` })
      } else if (margin >= 30) {
        tips.push({ type: 'good', icon: Award, color: '#2E7D32', title: `Strong margin — ${margin}% this week`, detail: `You keep ${formatKES(weekProfit)} out of every ${formatKES(weekIn)} earned. Keep it up!` })
      }
    }

    // Best selling product
    const productMap = {}
    records.filter(r => r.type === 'income' && r.date >= monthAgo).forEach(r => {
      productMap[r.category] = (productMap[r.category] || 0) + r.amount
    })
    const topProduct = Object.entries(productMap).sort((a, b) => b[1] - a[1])[0]
    if (topProduct) {
      tips.push({ type: 'insight', icon: ShoppingBag, color: '#1B2A4A', title: `Your best seller: ${topProduct[0]}`, detail: `${formatKES(topProduct[1])} earned this month from ${topProduct[0]}. Consider stocking more of this.` })
    }

    // Biggest expense
    const expenseMap = {}
    records.filter(r => r.type === 'expense' && r.date >= monthAgo).forEach(r => {
      expenseMap[r.category] = (expenseMap[r.category] || 0) + r.amount
    })
    const topExpense = Object.entries(expenseMap).sort((a, b) => b[1] - a[1])[0]
    if (topExpense && weekOut > 0) {
      const pct = Math.round((topExpense[1] / records.filter(r => r.type === 'expense' && r.date >= monthAgo).reduce((s, r) => s + r.amount, 0)) * 100)
      tips.push({ type: 'insight', icon: TrendingDown, color: '#E8913A', title: `Biggest cost: ${topExpense[0]} (${pct}%)`, detail: `${formatKES(topExpense[1])} spent on ${topExpense[0]} this month. Look for ways to reduce this.` })
    }

    // Waste alert
    const waste = records.filter(r => r.type === 'expense' && r.category === 'Waste/Damage' && r.date >= monthAgo).reduce((s, r) => s + r.amount, 0)
    if (waste > 0) {
      tips.push({ type: 'warning', icon: AlertTriangle, color: '#D32F2F', title: `${formatKES(waste)} lost to waste this month`, detail: 'Try buying smaller amounts more often, or sell faster before items go bad.' })
    }

    // Stock alerts
    const lowStock = stock.filter(s => (s.bought - s.sold) > 0 && (s.bought - s.sold) <= Math.ceil(s.bought * 0.2))
    if (lowStock.length > 0) {
      tips.push({ type: 'warning', icon: Package, color: '#F9A825', title: `Low stock: ${lowStock.map(s => s.name).join(', ')}`, detail: `These items are almost sold out. Restock soon so you don't lose sales.` })
    }

    const soldOut = stock.filter(s => s.sold >= s.bought)
    if (soldOut.length > 0) {
      const totalProfit = soldOut.reduce((s, item) => {
        const profitPer = item.sellPrice > 0 ? item.sellPrice - (item.buyPrice / item.bought) : 0
        return s + (item.sold * profitPer)
      }, 0)
      if (totalProfit > 0) {
        tips.push({ type: 'good', icon: Award, color: '#2E7D32', title: `Sold out items earned you ${formatKES(Math.round(totalProfit))}`, detail: `${soldOut.map(s => s.name).join(', ')} — all sold. Time to restock!` })
      }
    }

    // Customer insights
    if (customers.length > 0) {
      const recentSales = sales.filter(s => s.date >= weekAgo)
      const activeCustomers = new Set(recentSales.map(s => s.customerId)).size
      if (activeCustomers === 0 && customers.length >= 3) {
        tips.push({ type: 'warning', icon: AlertTriangle, color: '#F9A825', title: 'No customer sales this week', detail: `You have ${customers.length} customers saved. Send them a message on WhatsApp to bring them back.` })
      } else if (activeCustomers > 0) {
        tips.push({ type: 'insight', icon: TrendingUp, color: '#1B2A4A', title: `${activeCustomers} customers bought this week`, detail: `Out of ${customers.length} saved customers. Send a message to the rest to grow your sales.` })
      }
    }

    // Safe loan amount
    if (weekIn > 0 && weekProfit > 0) {
      const monthlyProfit = weekProfit * 4
      const safeLoan = monthlyProfit * 3
      tips.push({ type: 'insight', icon: Lightbulb, color: '#1B4965', title: `You could safely borrow up to ${formatKES(safeLoan)}`, detail: `Based on your weekly profit of ${formatKES(weekProfit)}. Monthly payment should stay below ${formatKES(Math.round(monthlyProfit * 0.3))}.` })
    }

    return tips
  }, [])

  const hasData = insights.length > 0

  return (
    <div>
      <div className="tool-header">
        <h1 style={{ color: 'var(--amber)' }}>Smart Insights</h1>
        <p>Tips and alerts based on your business data.</p>
      </div>

      {!hasData ? (
        <div className="card" style={{ background: 'var(--amber-light)', borderLeft: '4px solid var(--amber)' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--amber)', marginBottom: 8 }}>No insights yet</h3>
          <div style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.8 }}>
            <p style={{ marginBottom: 8 }}>
              Smart Insights reads your data from <strong>Money Tracker</strong> and <strong>My Customers</strong> and gives you advice.
            </p>
            <p>Start by:</p>
            <ol style={{ paddingLeft: 18, margin: 0 }}>
              <li>Recording a few sales and expenses in Money Tracker</li>
              <li>Adding your customers in My Customers</li>
              <li>Come back here to see what the app tells you</li>
            </ol>
          </div>
        </div>
      ) : (
        <>
          <div className="card" style={{ background: 'var(--navy-bg)', borderLeft: '4px solid var(--navy)', marginBottom: 16 }}>
            <div style={{ fontSize: 13, color: 'var(--gray-700)' }}>
              <strong>{insights.length} tips</strong> based on your business data. Use Money Tracker and My Customers more to get better insights.
            </div>
          </div>

          {insights.map((tip, i) => (
            <div key={i} className="card" style={{
              borderLeft: `4px solid ${tip.color}`,
              background: tip.type === 'warning' ? '#FFFDE7' : tip.type === 'good' ? 'var(--green-bg)' : '#fff'
            }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: `${tip.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <tip.icon size={18} color={tip.color} />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: tip.color, marginBottom: 4 }}>{tip.title}</div>
                  <div style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.6 }}>{tip.detail}</div>
                </div>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}
