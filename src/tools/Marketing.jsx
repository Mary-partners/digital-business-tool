import { useState, useMemo } from 'react'
import { MessageCircle, Star, Search, UserPlus, ShoppingBag, Bell, Send } from 'lucide-react'
import { useStorage, formatKES, formatDate } from './useStorage'
import { trackCustomerAdded, trackSaleRecorded } from './analytics'

export default function Marketing() {
  const [customers, setCustomers] = useStorage('soko_customers', [])
  const [sales, setSales] = useStorage('soko_sales', [])
  const [showAdd, setShowAdd] = useState(false)
  const [showSale, setShowSale] = useState(false)
  const [showBroadcast, setShowBroadcast] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('customers')
  const [broadcastMsg, setBroadcastMsg] = useState('')

  const stats = useMemo(() => {
    const now = new Date()
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString()
    const recentSales = sales.filter(s => s.date >= thirtyDaysAgo)
    return {
      total: customers.length,
      revenue: recentSales.reduce((s, r) => s + r.amount, 0),
    }
  }, [customers, sales])

  const filteredCustomers = useMemo(() => {
    if (!search) return customers
    const q = search.toLowerCase()
    return customers.filter(c => c.name.toLowerCase().includes(q) || (c.phone && c.phone.includes(q)))
  }, [customers, search])

  const customerSalesMap = useMemo(() => {
    const map = {}
    sales.forEach(s => {
      if (!map[s.customerId]) map[s.customerId] = { count: 0, total: 0, last: s.date }
      map[s.customerId].count++
      map[s.customerId].total += s.amount
      if (s.date > map[s.customerId].last) map[s.customerId].last = s.date
    })
    return map
  }, [sales])

  const needsFollowUp = useMemo(() => {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    return customers.filter(c => {
      const info = customerSalesMap[c.id]
      if (!info) return true
      return info.last < sevenDaysAgo
    })
  }, [customers, customerSalesMap])

  const handleAddCustomer = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    setCustomers([{ id: Date.now(), name: fd.get('name'), phone: fd.get('phone'), location: fd.get('location'), product: fd.get('product'), tag: fd.get('tag'), added: new Date().toISOString() }, ...customers])
    trackCustomerAdded()
    setShowAdd(false)
  }

  const handleAddSale = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const sale = { id: Date.now(), customerId: selectedCustomer.id, customerName: selectedCustomer.name, product: fd.get('product'), amount: Number(fd.get('amount')), date: new Date().toISOString() }
    setSales([sale, ...sales])
    trackSaleRecorded(sale.amount)
    setShowSale(false)
    setSelectedCustomer(null)
  }

  const sendBroadcast = (customer) => {
    const msg = broadcastMsg || `Hello! We have new stock today. Send a message to order.`
    const phone = customer.phone.replace(/^0/, '254')
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  const sendToAll = () => {
    const msg = broadcastMsg || `Hello! We have new stock today. Send a message to order.`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank')
  }

  return (
    <div>
      <div className="tool-header">
        <h1 style={{ color: 'var(--amber)' }}>My Customers</h1>
        <p>Remember every buyer. Sell to them again.</p>
      </div>

      {customers.length === 0 && (
        <div className="card" style={{ background: 'var(--amber-light)', borderLeft: '4px solid var(--amber)', marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--amber)', marginBottom: 8 }}>How to use this</h3>
          <div style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.8 }}>
            <p style={{ marginBottom: 8 }}>This tool helps you <strong>sell more to people who already buy from you</strong>.</p>
            <ol style={{ paddingLeft: 18, margin: 0 }}>
              <li><strong>Add your buyers</strong> — name, phone, what they buy</li>
              <li><strong>Send them offers on WhatsApp</strong> — "New stock today!"</li>
              <li><strong>See who comes back</strong> — the app shows your best customers</li>
              <li><strong>Get reminders</strong> — when someone has not bought in a while</li>
            </ol>
            <p style={{ marginTop: 10, fontWeight: 600, color: 'var(--amber)' }}>Start by adding your 3 best customers.</p>
          </div>
        </div>
      )}

      <div className="stat-row">
        <div className="stat-box" style={{ background: 'var(--amber-light)' }}>
          <div className="label" style={{ color: 'var(--amber)' }}>Customers</div>
          <div className="value" style={{ color: 'var(--amber)' }}>{stats.total}</div>
        </div>
        <div className="stat-box" style={{ background: 'var(--green-light)' }}>
          <div className="label" style={{ color: 'var(--green)' }}>30-Day Sales</div>
          <div className="value" style={{ color: 'var(--green)' }}>{formatKES(stats.revenue)}</div>
        </div>
      </div>

      {needsFollowUp.length > 0 && customers.length > 0 && (
        <div className="card" style={{ background: '#FFF8E1', borderColor: '#F9A825' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={18} color="#F9A825" />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{needsFollowUp.length} customers need a message</div>
              <div style={{ fontSize: 12, color: 'var(--gray-600)' }}>
                {needsFollowUp.slice(0, 3).map(c => c.name).join(', ')}{needsFollowUp.length > 3 ? ` +${needsFollowUp.length - 3} more` : ''}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="tab-row">
        <button className={`tab-btn ${tab === 'customers' ? 'active' : ''}`} onClick={() => setTab('customers')}>Customers</button>
        <button className={`tab-btn ${tab === 'broadcast' ? 'active' : ''}`} onClick={() => setTab('broadcast')}>Send Message</button>
        <button className={`tab-btn ${tab === 'sales' ? 'active' : ''}`} onClick={() => setTab('sales')}>Sales</button>
      </div>

      {tab === 'customers' && (
        <>
          <div style={{ position: 'relative', marginBottom: 12 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--gray-400)' }} />
            <input placeholder="Search customer..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', padding: '10px 12px 10px 36px', border: '1.5px solid var(--gray-300)', borderRadius: 8, fontSize: 14 }} />
          </div>
          <button className="btn btn-amber" style={{ marginBottom: 12 }} onClick={() => setShowAdd(true)}>
            <UserPlus size={18} /> Add Customer
          </button>
          <div className="card">
            {filteredCustomers.length === 0 ? (
              <div className="empty-state"><p>No customers yet. Add your first buyer!</p></div>
            ) : filteredCustomers.map(c => {
              const info = customerSalesMap[c.id]
              return (
                <div className="list-item" key={c.id}>
                  <div className="left">
                    <div className="primary">
                      {c.name}
                      {info && info.count >= 3 && <span className="badge" style={{ background: 'var(--amber-light)', color: 'var(--amber)', marginLeft: 6 }}><Star size={10} /> Loyal</span>}
                    </div>
                    <div className="secondary">
                      {c.product}{c.location ? ` · ${c.location}` : ''}{info ? ` · ${info.count} orders` : ' · No orders yet'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => { setSelectedCustomer(c); setShowSale(true) }}
                      style={{ background: 'var(--green-light)', border: 'none', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}>
                      <ShoppingBag size={14} color="var(--green)" />
                    </button>
                    {c.phone && (
                      <a href={`https://wa.me/254${c.phone.replace(/^0/, '')}`}
                        style={{ background: '#E8F5E9', border: 'none', borderRadius: 8, padding: '6px 10px', display: 'flex', alignItems: 'center' }}>
                        <MessageCircle size={14} color="#25D366" />
                      </a>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {tab === 'broadcast' && (
        <div>
          <div className="card" style={{ background: '#E8F5E9', borderLeft: '4px solid #25D366', marginBottom: 12 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Send to Customers on WhatsApp</h3>
            <p style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.6 }}>
              Write a message once, then send it to your customers. Tell them about new stock, special prices, or discounts.
            </p>
          </div>

          <div className="form-group">
            <label>Your message</label>
            <textarea
              value={broadcastMsg}
              onChange={e => setBroadcastMsg(e.target.value)}
              placeholder="e.g. Hello! New stock just arrived. Good prices today. Reply to order."
              rows={4}
              style={{ width: '100%', padding: 12, border: '1.5px solid var(--gray-300)', borderRadius: 8, fontSize: 14, resize: 'vertical' }}
            />
          </div>

          {customers.filter(c => c.phone).length > 0 ? (
            <>
              <button className="btn" style={{ background: '#25D366', color: 'white', marginBottom: 16 }} onClick={sendToAll}>
                <Send size={16} /> Open WhatsApp with this message
              </button>

              <div className="card">
                <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Or send to one person:</h3>
                {customers.filter(c => c.phone).map(c => (
                  <div className="list-item" key={c.id}>
                    <div className="left">
                      <div className="primary">{c.name}</div>
                      <div className="secondary">{c.phone} · {c.product}</div>
                    </div>
                    <button onClick={() => sendBroadcast(c)}
                      style={{ background: '#E8F5E9', border: 'none', borderRadius: 8, padding: '8px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: '#25D366' }}>
                      <Send size={12} /> Send
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="card" style={{ textAlign: 'center', color: 'var(--gray-500)' }}>
              <p>Add customers with phone numbers first.</p>
            </div>
          )}
        </div>
      )}

      {tab === 'sales' && (
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Recent Sales</h3>
          {sales.length === 0 ? (
            <div className="empty-state"><p>No sales recorded yet.</p></div>
          ) : sales.slice(0, 20).map(s => (
            <div className="list-item" key={s.id}>
              <div className="left">
                <div className="primary">{s.customerName}</div>
                <div className="secondary">{s.product} · {formatDate(s.date)}</div>
              </div>
              <span className="amount income">+{formatKES(s.amount)}</span>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Add Customer</h2>
            <form onSubmit={handleAddCustomer}>
              <div className="form-group"><label>Name</label><input name="name" required placeholder="e.g. Joyce" autoFocus /></div>
              <div className="form-group"><label>Phone number</label><input name="phone" type="tel" placeholder="e.g. 0712345678" /></div>
              <div className="form-group"><label>Location</label><input name="location" placeholder="e.g. Market, town name" /></div>
              <div className="form-group"><label>What do they buy?</label><input name="product" required placeholder="e.g. Tomatoes, Shirts" /></div>
              <div className="form-group"><label>Type</label>
                <select name="tag"><option value="regular">Regular buyer</option><option value="wholesale">Wholesale</option><option value="new">New customer</option><option value="business">Business/Restaurant</option></select>
              </div>
              <button type="submit" className="btn btn-amber">Save Customer</button>
            </form>
          </div>
        </div>
      )}

      {showSale && selectedCustomer && (
        <div className="modal-overlay" onClick={() => { setShowSale(false); setSelectedCustomer(null) }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Record Sale — {selectedCustomer.name}</h2>
            <form onSubmit={handleAddSale}>
              <div className="form-group"><label>What did they buy?</label><input name="product" required placeholder="e.g. 5 pieces" autoFocus /></div>
              <div className="form-group"><label>How much did they pay? (KES)</label><input name="amount" type="number" required placeholder="e.g. 500" min="1" /></div>
              <button type="submit" className="btn btn-green">Save Sale</button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
