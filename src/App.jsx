import { useState, useEffect } from 'react'
import Home from './tools/Home'
import Finances from './tools/Finances'
import Marketing from './tools/Marketing'
import LoanReady from './tools/LoanReady'
import SmartInsights from './tools/SmartInsights'
import AdminDashboard from './tools/AdminDashboard'
import { Home as HomeIcon, Wallet, Users, TrendingUp, Lightbulb } from 'lucide-react'
import { trackToolOpen, trackRegistration, migrateLocalEvents } from './tools/analytics'
import './App.css'

const TOOLS = [
  { id: 'home', name: 'Home', icon: HomeIcon, color: '#1B2A4A' },
  { id: 'money', name: 'Money', icon: Wallet, color: '#1B2A4A' },
  { id: 'customers', name: 'Customers', icon: Users, color: '#E8913A' },
  { id: 'credit', name: 'Credit', icon: TrendingUp, color: '#1B4965' },
  { id: 'insights', name: 'Insights', icon: Lightbulb, color: '#E8913A' },
]

export default function App() {
  const [active, setActive] = useState('home')
  const [user, setUser] = useState(null)
  const [showOnboard, setShowOnboard] = useState(true)
  const isAdmin = window.location.search.includes('admin=true')

  useEffect(() => {
    const saved = localStorage.getItem('digithrive_user')
    if (saved) { setUser(JSON.parse(saved)); setShowOnboard(false) }
    migrateLocalEvents()
  }, [])

  useEffect(() => {
    if (active && !showOnboard) trackToolOpen(active)
  }, [active, showOnboard])

  const handleOnboard = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const userData = { name: fd.get('name'), business: fd.get('business'), phone: fd.get('phone'), location: fd.get('location'), businessType: fd.get('businessType'), created: new Date().toISOString() }
    localStorage.setItem('digithrive_user', JSON.stringify(userData))
    setUser(userData); setShowOnboard(false); trackRegistration(userData)
  }

  if (isAdmin) return <AdminDashboard />

  if (showOnboard) {
    return (
      <div className="onboard">
        <div className="onboard-card">
          <div className="onboard-header">
            <h1>Digital Business Tool</h1>
            <p>Your business. Your phone. Your growth.</p>
          </div>
          <form onSubmit={handleOnboard}>
            <label>Your name</label>
            <input name="name" required placeholder="e.g. Mary" />
            <label>Business name</label>
            <input name="business" required placeholder="e.g. Mary's Shop" />
            <label>Phone number</label>
            <input name="phone" type="tel" required placeholder="e.g. 0712345678" />
            <label>What do you sell or do?</label>
            <select name="businessType" required>
              <option value="">Pick one</option>
              <option value="food_retail">Food (shop, market, kiosk)</option>
              <option value="general_retail">General shop (clothes, beauty, electronics)</option>
              <option value="services">Services (salon, repairs, cleaning)</option>
              <option value="food_processing">Food making (baking, cooking, drinks)</option>
              <option value="farming">Farming or livestock</option>
              <option value="crafts">Crafts or handmade goods</option>
              <option value="other">Other</option>
            </select>
            <label>Where is your business?</label>
            <input name="location" required placeholder="e.g. Kampala, Nairobi, Lagos" />
            <button type="submit">Start Now</button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <h2>Digital Business Tool</h2>
          <span className="user-greeting">Hi {user?.name?.split(' ')[0]} — {user?.business}</span>
        </div>
      </header>
      <main className="app-main">
        {active === 'home' && <Home onNavigate={(tab) => setActive(tab)} userName={user?.name} />}
        {active === 'money' && <Finances />}
        {active === 'customers' && <Marketing />}
        {active === 'credit' && <LoanReady />}
        {active === 'insights' && <SmartInsights />}
      </main>
      <nav className="bottom-nav">
        {TOOLS.map(t => (
          <button key={t.id} className={`nav-btn ${active === t.id ? 'active' : ''}`} onClick={() => setActive(t.id)} style={{ '--tool-color': t.color }}>
            <t.icon size={20} /><span>{t.name}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
