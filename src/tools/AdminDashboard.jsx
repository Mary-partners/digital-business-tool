import { useState, useEffect, useCallback } from 'react'
import { Users, Activity, Wallet, TrendingUp, RefreshCw, Download, LogOut, Shield, Target, Zap, ChevronDown, ChevronUp, Search, ArrowUpRight, ArrowDownRight, BarChart3, UserCheck, Lightbulb, DollarSign } from 'lucide-react'
import { supabase } from './supabaseClient'

/* ════════════════════════════════════════════════════
   ADMIN DASHBOARD — Desktop Analytics Console
   ════════════════════════════════════════════════════ */

export default function AdminDashboard() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [authView, setAuthView] = useState('login')
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState(null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [period, setPeriod] = useState('all')
  const [lastRefresh, setLastRefresh] = useState(null)
  const [tab, setTab] = useState('overview')
  const [searchUser, setSearchUser] = useState('')
  const [expandedUser, setExpandedUser] = useState(null)

  // ── Auth lifecycle ──
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) loadProfile(session.user.id)
      else setAuthLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_ev, session) => {
      setSession(session)
      if (session) loadProfile(session.user.id)
      else { setProfile(null); setAuthLoading(false) }
    })
    return () => subscription.unsubscribe()
  }, [])

  const loadProfile = async (uid) => {
    const { data } = await supabase.from('admin_profiles').select('*').eq('user_id', uid).single()
    if (data) setProfile(data)
    else setAuthView('setup-profile')
    setAuthLoading(false)
  }

  const handleLogin = async (e) => {
    e.preventDefault(); setAuthError(null); setAuthLoading(true)
    const fd = new FormData(e.target)
    const { error } = await supabase.auth.signInWithPassword({ email: fd.get('email'), password: fd.get('password') })
    if (error) setAuthError(error.message)
    setAuthLoading(false)
  }

  const handleSignup = async (e) => {
    e.preventDefault(); setAuthError(null); setAuthLoading(true)
    const fd = new FormData(e.target)
    const { error } = await supabase.auth.signUp({ email: fd.get('email'), password: fd.get('password') })
    if (error) setAuthError(error.message)
    else { setAuthError(null); setAuthView('setup-profile') }
    setAuthLoading(false)
  }

  const handleProfileSetup = async (e) => {
    e.preventDefault(); setAuthError(null); setAuthLoading(true)
    const fd = new FormData(e.target)
    const { data, error } = await supabase.from('admin_profiles').insert([{
      user_id: session.user.id, full_name: fd.get('full_name'),
      role: fd.get('role'), organisation: fd.get('organisation'),
      phone: fd.get('phone'), created_at: new Date().toISOString()
    }]).select().single()
    if (error) setAuthError(error.message)
    else setProfile(data)
    setAuthLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setSession(null); setProfile(null); setEvents([]); setAuthView('login')
  }

  // ── Data fetching ──
  const fetchEvents = useCallback(async () => {
    if (!session) return
    setLoading(true); setError(null)
    try {
      let q = supabase.from('events').select('*').order('timestamp', { ascending: false }).limit(10000)
      if (period === 'today') q = q.gte('timestamp', new Date().toISOString().split('T')[0])
      else if (period === 'week') q = q.gte('timestamp', new Date(Date.now() - 7 * 86400000).toISOString())
      else if (period === 'month') q = q.gte('timestamp', new Date(Date.now() - 30 * 86400000).toISOString())
      const { data, error } = await q
      if (error) throw error
      setEvents(data || []); setLastRefresh(new Date())
    } catch (err) { setError(err.message) } finally { setLoading(false) }
  }, [session, period])

  useEffect(() => { if (session && profile) fetchEvents() }, [session, profile, fetchEvents])

  // ── Auth screens ──
  if (authLoading && !session) return <AuthShell><p style={{ textAlign: 'center', color: '#888' }}>Loading...</p></AuthShell>

  if (!session) return (
    <AuthShell>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div style={css.authIcon}><Shield size={28} color="#1B2A4A" /></div>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 4px' }}>Admin Dashboard</h1>
        <p style={{ fontSize: 14, color: '#999', margin: 0 }}>Digital Business Tool Analytics</p>
      </div>
      {authView === 'login' ? (
        <form onSubmit={handleLogin}>
          <Label>Email</Label><Input name="email" type="email" required placeholder="admin@example.com" />
          <Label>Password</Label><Input name="password" type="password" required placeholder="Your password" />
          {authError && <Err>{authError}</Err>}
          <Btn type="submit">{authLoading ? 'Signing in...' : 'Sign In'}</Btn>
          <p style={css.switchText}>No account? <button type="button" onClick={() => { setAuthView('signup'); setAuthError(null) }} style={css.switchLink}>Create Account</button></p>
        </form>
      ) : (
        <form onSubmit={handleSignup}>
          <Label>Email</Label><Input name="email" type="email" required placeholder="admin@example.com" />
          <Label>Password</Label><Input name="password" type="password" required minLength={6} placeholder="Min 6 characters" />
          {authError && <Err>{authError}</Err>}
          <Btn type="submit">{authLoading ? 'Creating...' : 'Create Account'}</Btn>
          <p style={css.switchText}>Have an account? <button type="button" onClick={() => { setAuthView('login'); setAuthError(null) }} style={css.switchLink}>Sign In</button></p>
        </form>
      )}
    </AuthShell>
  )

  if (!profile) return (
    <AuthShell>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div style={css.authIcon}><Users size={28} color="#1B2A4A" /></div>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 4px' }}>Complete Your Profile</h1>
        <p style={{ fontSize: 14, color: '#999', margin: 0 }}>Set up access to the analytics dashboard</p>
      </div>
      <form onSubmit={handleProfileSetup}>
        <Label>Full Name</Label><Input name="full_name" required placeholder="e.g. Mary Ndinda" />
        <Label>Role</Label>
        <select name="role" required style={css.input}>
          <option value="">Select your role</option>
          <option value="project_lead">Project Lead</option>
          <option value="project_manager">Project Manager</option>
          <option value="m_and_e">Monitoring & Evaluation</option>
          <option value="partner_admin">Partner Admin</option>
          <option value="facilitator">Field Facilitator</option>
          <option value="tech_admin">Tech Admin</option>
        </select>
        <Label>Organisation</Label><Input name="organisation" required placeholder="e.g. My Organisation" />
        <Label>Phone (optional)</Label><Input name="phone" type="tel" placeholder="+254712345678" />
        {authError && <Err>{authError}</Err>}
        <Btn type="submit">{authLoading ? 'Saving...' : 'Complete Setup'}</Btn>
      </form>
    </AuthShell>
  )

  // ── Computed analytics ──
  const regs = events.filter(e => e.event === 'registration')
  const uids = [...new Set(events.map(e => e.user_id).filter(Boolean))]
  const opens = events.filter(e => e.event === 'tool_open')
  const txns = events.filter(e => e.event === 'transaction')
  const custs = events.filter(e => e.event === 'customer_added')
  const sales = events.filter(e => e.event === 'sale_recorded')
  const checks = events.filter(e => e.event === 'checklist_item')
  const fsps = events.filter(e => e.event === 'fsp_viewed')

  const toolMap = opens.reduce((a, e) => { a[e.tool] = (a[e.tool] || 0) + 1; return a }, {})
  const TOOL_COLORS = { home: '#1B2A4A', money: '#1B2A4A', customers: '#E8913A', credit: '#1B4965', insights: '#E8913A' }
  const TOOL_NAMES = { home: 'Home', money: 'Money Tracker', customers: 'My Customers', credit: 'Credit Score', insights: 'Smart Insights' }
  const BIZ_TYPES = { food: 'Food Shop/Stall', general_shop: 'General Shop', services: 'Services', food_making: 'Food Making', farming: 'Farming', crafts: 'Crafts', other: 'Other' }
  const ROLES = { project_lead: 'Project Lead', project_manager: 'Project Manager', m_and_e: 'M&E', partner_admin: 'Partner Admin', facilitator: 'Facilitator', tech_admin: 'Tech Admin', programme_lead: 'Project Lead', programme_manager: 'Project Manager' }
  const EVENT_LABELS = { registration: 'Registered', tool_open: 'Opened tool', transaction: 'Transaction', customer_added: 'Added customer', sale_recorded: 'Sale', checklist_item: 'Checklist', fsp_viewed: 'Viewed lender', stock_added: 'Added stock', insight_viewed: 'Viewed insight' }

  const locMap = regs.reduce((a, e) => { const k = e.location || 'Unknown'; a[k] = (a[k] || 0) + 1; return a }, {})
  const btMap = regs.reduce((a, e) => { const k = e.business_type || 'Unknown'; a[k] = (a[k] || 0) + 1; return a }, {})

  const totalIn = txns.filter(e => e.type === 'income').reduce((s, e) => s + (Number(e.amount) || 0), 0)
  const totalOut = txns.filter(e => e.type === 'expense').reduce((s, e) => s + (Number(e.amount) || 0), 0)

  // Daily activity (30 days)
  const daily = {}
  for (let i = 29; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); daily[d.toISOString().split('T')[0]] = 0 }
  events.forEach(e => { const k = e.timestamp?.split('T')[0]; if (k in daily) daily[k]++ })
  const maxDaily = Math.max(...Object.values(daily), 1)

  // Funnel
  const usersOf = t => new Set(opens.filter(e => e.tool === t).map(e => e.user_id)).size
  const funnel = [
    { label: 'Registered', value: regs.length, color: '#1B2A4A' },
    { label: 'Used Money Tracker', value: usersOf('money'), color: '#3A5A8A' },
    { label: 'Recorded Transaction', value: new Set(txns.map(e => e.user_id)).size, color: '#1B4965' },
    { label: 'Added Customer', value: new Set(custs.map(e => e.user_id)).size, color: '#E8913A' },
    { label: 'Used Credit Score', value: usersOf('credit'), color: '#1B4965' },
    { label: 'Viewed Insights', value: usersOf('insights'), color: '#E8913A' },
  ]
  const maxFunnel = Math.max(...funnel.map(f => f.value), 1)

  // Per-user map
  const uMap = {}
  events.forEach(e => {
    if (!e.user_id) return
    if (!uMap[e.user_id]) uMap[e.user_id] = { id: e.user_id, name: '', biz: '', type: '', loc: '', evts: [], tools: new Set(), first: e.timestamp, last: e.timestamp }
    const u = uMap[e.user_id]; u.evts.push(e)
    if (e.tool) u.tools.add(e.tool)
    if (e.user_name) u.name = e.user_name
    if (e.business_name) u.biz = e.business_name
    if (e.location) u.loc = e.location
    if (e.business_type) u.type = e.business_type
    if (e.timestamp < u.first) u.first = e.timestamp
    if (e.timestamp > u.last) u.last = e.timestamp
  })
  let userList = Object.values(uMap).sort((a, b) => b.evts.length - a.evts.length)
  if (searchUser) {
    const q = searchUser.toLowerCase()
    userList = userList.filter(u => (u.name + u.biz + u.loc).toLowerCase().includes(q))
  }

  const fmt = n => n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n)
  const money = n => Number(n).toLocaleString()
  const timeAgo = ts => {
    if (!ts) return '—'
    const d = Math.floor((Date.now() - new Date(ts)) / 86400000)
    return d === 0 ? 'Today' : d === 1 ? 'Yesterday' : d + 'd ago'
  }

  const exportCSV = () => {
    const cols = ['event','user_id','user_name','business_name','business_type','location','tool','type','amount','category','timestamp']
    const csv = [cols.join(','), ...events.map(e => cols.map(c => JSON.stringify(e[c] ?? '')).join(','))].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `analytics-${period}-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  const NAV = [
    { id: 'overview', icon: BarChart3, label: 'Overview' },
    { id: 'users', icon: Users, label: 'Users' },
    { id: 'engagement', icon: Target, label: 'Engagement' },
    { id: 'tools', icon: Zap, label: 'Tools' },
    { id: 'feed', icon: Activity, label: 'Activity Feed' },
  ]

  // ── Dashboard shell ──
  return (
    <div style={css.shell}>
      {/* Sidebar */}
      <nav style={css.sidebar}>
        <div style={css.brand}>
          <h1 style={css.brandName}>Digital Business Tool</h1>
          <span style={css.brandSub}>ANALYTICS DASHBOARD</span>
        </div>
        <div style={css.navList}>
          {NAV.map(n => (
            <button key={n.id} onClick={() => setTab(n.id)}
              style={{ ...css.navItem, ...(tab === n.id ? css.navActive : {}) }}>
              <n.icon size={18} /> <span>{n.label}</span>
            </button>
          ))}
        </div>
        <div style={css.sideFooter}>
          <div style={css.userInfo}>
            <div style={css.avatar}>{profile.full_name?.[0]}</div>
            <div>
              <div style={css.userName}>{profile.full_name}</div>
              <div style={css.userRole}>{ROLES[profile.role] || profile.role}</div>
            </div>
          </div>
          <button onClick={handleLogout} style={css.logoutBtn}><LogOut size={14} /> Sign out</button>
        </div>
      </nav>

      {/* Main content */}
      <div style={css.main}>
        {/* Header bar */}
        <header style={css.header}>
          <div>
            <h2 style={css.pageTitle}>
              {{ overview: 'Overview', users: 'Users', engagement: 'Engagement', tools: 'Tools', feed: 'Activity Feed' }[tab]}
            </h2>
            <span style={css.headerSub}>
              {profile.organisation}{lastRefresh ? ` \u00B7 Updated ${lastRefresh.toLocaleTimeString()}` : ''}
            </span>
          </div>
          <div style={css.headerActions}>
            <div style={css.periodGroup}>
              {[['today','Today'],['week','7 Days'],['month','30 Days'],['all','All Time']].map(([k,l]) => (
                <button key={k} onClick={() => setPeriod(k)}
                  style={{ ...css.periodBtn, ...(period === k ? css.periodActive : {}) }}>{l}</button>
              ))}
            </div>
            <button onClick={fetchEvents} style={css.actionBtn}><RefreshCw size={14} /> Refresh</button>
            <button onClick={exportCSV} style={{ ...css.actionBtn, background: '#1B4965' }}><Download size={14} /> Export</button>
          </div>
        </header>

        {loading && <div style={css.loading}>Loading analytics...</div>}
        {error && <div style={css.error}>Error: {error}</div>}

        <div style={css.page}>

          {/* ═══════════ OVERVIEW ═══════════ */}
          {tab === 'overview' && <>
            {/* KPI Cards */}
            <div style={css.grid4}>
              <KPI label="Total Users" value={fmt(regs.length)} sub={`${uids.length} active (${regs.length ? Math.round(uids.length/regs.length*100) : 0}%)`} icon={Users} color="#1B2A4A" />
              <KPI label="Transactions" value={fmt(txns.length)} sub={`${money(totalIn)} in \u00B7 ${money(totalOut)} out`} icon={DollarSign} color="#1B4965" />
              <KPI label="Customers" value={fmt(custs.length)} sub={`${sales.length} sales recorded`} icon={Users} color="#E8913A" />
              <KPI label="Events" value={fmt(events.length)} sub={period === 'all' ? 'all time' : `in ${period}`} icon={Activity} color="#6B21A8" />
            </div>

            {/* Chart */}
            <Card title="Daily Activity" subtitle={`Last 30 days \u00B7 ${events.length} total events`}>
              <div style={css.chart}>
                {Object.entries(daily).map(([d, c]) => (
                  <div key={d} style={css.chartBar} title={`${d}: ${c} events`}>
                    <div style={css.barTrack}>
                      <div style={{ ...css.barFill, height: `${(c / maxDaily) * 100}%` }} />
                    </div>
                    <span style={css.barLabel}>{d.slice(8)}</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Two columns: Financial + Funnel */}
            <div style={css.grid2}>
              <Card title="Financial Summary">
                <div style={css.finGrid}>
                  <FinStat icon={ArrowUpRight} color="#16a34a" label="Total Income" value={money(totalIn)} />
                  <FinStat icon={ArrowDownRight} color="#dc2626" label="Total Expenses" value={money(totalOut)} />
                  <FinStat icon={TrendingUp} color="#1B4965" label="Net Profit" value={money(totalIn - totalOut)} />
                  <FinStat icon={Lightbulb} color="#E8913A" label="Insights Users" value={String(usersOf('insights'))} />
                </div>
              </Card>
              <Card title="User Journey">
                {funnel.map((f, i) => (
                  <div key={i} style={css.funnelRow}>
                    <span style={css.funnelLabel}>{f.label}</span>
                    <div style={css.funnelTrack}>
                      <div style={{ ...css.funnelFill, width: `${(f.value / maxFunnel) * 100}%`, background: f.color }} />
                    </div>
                    <span style={css.funnelVal}>{f.value}</span>
                    {i > 0 && funnel[i-1].value > 0 && (
                      <span style={{ ...css.funnelPct, color: f.value / funnel[i-1].value >= 0.5 ? '#1B2A4A' : '#dc2626' }}>
                        {Math.round(f.value / funnel[i-1].value * 100)}%
                      </span>
                    )}
                  </div>
                ))}
              </Card>
            </div>

            {/* Two columns: Location + Business Type */}
            <div style={css.grid2}>
              <Card title="Locations">
                {Object.entries(locMap).sort((a,b) => b[1]-a[1]).map(([loc, count]) => (
                  <div key={loc} style={css.distRow}>
                    <span style={css.distLabel}>{loc}</span>
                    <div style={css.distTrack}>
                      <div style={{ ...css.distFill, width: `${(count / Math.max(...Object.values(locMap))) * 100}%` }} />
                    </div>
                    <span style={css.distVal}>{count}</span>
                  </div>
                ))}
                {!Object.keys(locMap).length && <Empty>No data yet</Empty>}
              </Card>
              <Card title="Business Types">
                {Object.entries(btMap).sort((a,b) => b[1]-a[1]).map(([bt, count]) => (
                  <div key={bt} style={css.distRow}>
                    <span style={css.distLabel}>{BIZ_TYPES[bt] || bt}</span>
                    <div style={css.distTrack}>
                      <div style={{ ...css.distFill, width: `${(count / Math.max(...Object.values(btMap))) * 100}%`, background: '#E8913A' }} />
                    </div>
                    <span style={css.distVal}>{count}</span>
                  </div>
                ))}
                {!Object.keys(btMap).length && <Empty>No data yet</Empty>}
              </Card>
            </div>
          </>}

          {/* ═══════════ USERS ═══════════ */}
          {tab === 'users' && <>
            <div style={css.searchBar}>
              <Search size={18} color="#aaa" />
              <input value={searchUser} onChange={e => setSearchUser(e.target.value)}
                placeholder="Search by name, business, or location..." style={css.searchInput} />
              <span style={css.searchCount}>{userList.length} users</span>
            </div>
            <div style={css.table}>
              <div style={css.tableHead}>
                <span style={{ width: '22%' }}>User</span>
                <span style={{ width: '22%' }}>Business</span>
                <span style={{ width: '16%' }}>Location</span>
                <span style={{ width: '10%', textAlign: 'center' }}>Events</span>
                <span style={{ width: '10%', textAlign: 'center' }}>Tools</span>
                <span style={{ width: '14%' }}>Last Active</span>
                <span style={{ width: '6%' }}></span>
              </div>
              {userList.slice(0, 100).map(u => (
                <div key={u.id}>
                  <div style={css.tableRow} onClick={() => setExpandedUser(expandedUser === u.id ? null : u.id)}>
                    <span style={{ width: '22%', fontWeight: 600, color: '#111' }}>{u.name || u.id.slice(0, 10)}</span>
                    <span style={{ width: '22%', color: '#555' }}>{u.biz || '—'}</span>
                    <span style={{ width: '16%', color: '#777' }}>{u.loc || '—'}</span>
                    <span style={{ width: '10%', textAlign: 'center', fontWeight: 700 }}>{u.evts.length}</span>
                    <span style={{ width: '10%', textAlign: 'center' }}>{u.tools.size}/5</span>
                    <span style={{ width: '14%', color: '#888' }}>{timeAgo(u.last)}</span>
                    <span style={{ width: '6%', textAlign: 'center', color: '#ccc' }}>
                      {expandedUser === u.id ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
                    </span>
                  </div>
                  {expandedUser === u.id && (
                    <div style={css.expandedRow}>
                      <div style={css.expandGrid}>
                        <div><strong>Type:</strong> {BIZ_TYPES[u.type] || u.type || '—'}</div>
                        <div><strong>First seen:</strong> {new Date(u.first).toLocaleDateString()}</div>
                        <div><strong>Transactions:</strong> {u.evts.filter(e => e.event === 'transaction').length}</div>
                        <div><strong>Customers:</strong> {u.evts.filter(e => e.event === 'customer_added').length}</div>
                        <div><strong>Checklist done:</strong> {u.evts.filter(e => e.event === 'checklist_item' && e.completed).length}</div>
                        <div><strong>Lenders viewed:</strong> {u.evts.filter(e => e.event === 'fsp_viewed').length}</div>
                      </div>
                      <div style={{ marginTop: 10, fontSize: 14, color: '#555' }}>
                        <strong>Tools used:</strong> {[...u.tools].map(t => TOOL_NAMES[t] || t).join(', ') || 'None'}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {!userList.length && <Empty>No users found</Empty>}
            </div>
          </>}

          {/* ═══════════ ENGAGEMENT ═══════════ */}
          {tab === 'engagement' && <>
            <div style={css.grid2}>
              <Card title="Engagement Funnel">
                <p style={{ fontSize: 13, color: '#888', margin: '0 0 20px' }}>Conversion at each stage</p>
                {funnel.map((f, i) => (
                  <div key={i} style={css.funnelRow}>
                    <span style={{ ...css.funnelLabel, width: 180 }}>{f.label}</span>
                    <div style={css.funnelTrack}>
                      <div style={{ ...css.funnelFill, width: `${(f.value / maxFunnel) * 100}%`, background: f.color }} />
                    </div>
                    <span style={css.funnelVal}>{f.value}</span>
                    {i > 0 && funnel[i-1].value > 0 && (
                      <span style={{ ...css.funnelPct, color: f.value / funnel[i-1].value >= 0.5 ? '#1B2A4A' : '#dc2626' }}>
                        {Math.round(f.value / funnel[i-1].value * 100)}%
                      </span>
                    )}
                  </div>
                ))}
              </Card>
              <Card title="Financial Overview">
                <div style={css.finGrid}>
                  <FinStat icon={ArrowUpRight} color="#16a34a" label="Total Income" value={money(totalIn)} />
                  <FinStat icon={ArrowDownRight} color="#dc2626" label="Total Expenses" value={money(totalOut)} />
                  <FinStat icon={TrendingUp} color="#1B4965" label="Net Profit" value={money(totalIn - totalOut)} />
                  <FinStat icon={Wallet} color="#6B21A8" label="Transactions" value={String(txns.length)} />
                </div>
              </Card>
            </div>
          </>}

          {/* ═══════════ TOOLS ═══════════ */}
          {tab === 'tools' && <>
            <div style={css.grid5}>
              {['home','money','customers','credit','insights'].map(t => {
                const o = toolMap[t] || 0
                const u = new Set(opens.filter(e => e.tool === t).map(e => e.user_id)).size
                return (
                  <div key={t} style={{ ...css.toolCard, borderTop: `4px solid ${TOOL_COLORS[t]}` }}>
                    <div style={css.toolName}>{TOOL_NAMES[t]}</div>
                    <div style={css.toolStats}>
                      <div><div style={css.toolNum}>{o}</div><div style={css.toolSub}>opens</div></div>
                      <div><div style={css.toolNum}>{u}</div><div style={css.toolSub}>users</div></div>
                      <div><div style={css.toolNum}>{u > 0 ? (o/u).toFixed(1) : '0'}</div><div style={css.toolSub}>avg/user</div></div>
                    </div>
                  </div>
                )
              })}
            </div>
            <div style={css.grid2}>
              <Card title="Tool Usage Share">
                {Object.entries(toolMap).sort((a,b) => b[1]-a[1]).map(([t, c]) => {
                  const total = Object.values(toolMap).reduce((s,v) => s+v, 0)
                  return (
                    <div key={t} style={css.distRow}>
                      <span style={{ ...css.distLabel, width: 130 }}>{TOOL_NAMES[t] || t}</span>
                      <div style={css.distTrack}>
                        <div style={{ ...css.distFill, width: `${(c / Math.max(...Object.values(toolMap))) * 100}%`, background: TOOL_COLORS[t] || '#1B2A4A' }} />
                      </div>
                      <span style={css.distVal}>{c} ({Math.round(c/total*100)}%)</span>
                    </div>
                  )
                })}
              </Card>
              <Card title="Credit Score Details">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 8 }}>
                  <StatBlock value={checks.filter(e => e.completed).length} label="Checklist items done" />
                  <StatBlock value={new Set(checks.map(e => e.user_id)).size} label="Users on checklist" />
                  <StatBlock value={fsps.length} label="Lender views" />
                  <StatBlock value={new Set(fsps.map(e => e.user_id)).size} label="Users explored lenders" />
                </div>
              </Card>
            </div>
          </>}

          {/* ═══════════ ACTIVITY FEED ═══════════ */}
          {tab === 'feed' && (
            <Card title="Live Activity Feed" subtitle={`${events.length} events`}>
              <div style={{ maxHeight: 700, overflowY: 'auto' }}>
                {events.slice(0, 200).map((e, i) => (
                  <div key={i} style={css.feedRow}>
                    <div style={{ ...css.feedDot, background: TOOL_COLORS[e.tool] || '#1B2A4A' }} />
                    <div style={{ flex: 1, fontSize: 14, color: '#333' }}>
                      <strong>{e.user_name || e.user_id?.slice(0, 10) || 'User'}</strong>{' '}
                      {EVENT_LABELS[e.event] || e.event}
                      {e.tool && <span style={{ color: TOOL_COLORS[e.tool], fontWeight: 600 }}> {TOOL_NAMES[e.tool] || e.tool}</span>}
                      {e.amount && ` — ${money(e.amount)}`}
                    </div>
                    <span style={css.feedTime}>{e.timestamp ? new Date(e.timestamp).toLocaleString() : ''}</span>
                  </div>
                ))}
                {!events.length && <Empty>No events yet. Activity will appear as users interact with the app.</Empty>}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════
   Reusable components
   ═══════════════════════════════════════ */

function AuthShell({ children }) {
  return (
    <div style={css.authWrap}>
      <div style={css.authCard}>{children}</div>
    </div>
  )
}

function Label({ children }) { return <label style={css.label}>{children}</label> }
function Input(props) { return <input {...props} style={css.input} /> }
function Btn({ children, ...props }) { return <button {...props} style={css.btn}>{children}</button> }
function Err({ children }) { return <p style={css.errMsg}>{children}</p> }
function Empty({ children }) { return <p style={css.empty}>{children}</p> }

function Card({ title, subtitle, children }) {
  return (
    <div style={css.card}>
      <div style={css.cardHead}>
        <h3 style={css.cardTitle}>{title}</h3>
        {subtitle && <span style={css.cardSub}>{subtitle}</span>}
      </div>
      {children}
    </div>
  )
}

function KPI({ label, value, sub, icon: Icon, color }) {
  return (
    <div style={css.kpi}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={css.kpiLabel}>{label}</div>
          <div style={css.kpiValue}>{value}</div>
        </div>
        <div style={{ ...css.kpiIcon, background: color + '14' }}><Icon size={22} color={color} /></div>
      </div>
      <div style={css.kpiSub}>{sub}</div>
    </div>
  )
}

function FinStat({ icon: Icon, color, label, value }) {
  return (
    <div style={css.finStat}>
      <Icon size={22} color={color} style={{ flexShrink: 0 }} />
      <div>
        <div style={css.finVal}>{value}</div>
        <div style={css.finLabel}>{label}</div>
      </div>
    </div>
  )
}

function StatBlock({ value, label }) {
  return (
    <div style={css.statBlock}>
      <div style={css.statNum}>{value}</div>
      <div style={css.statLabel}>{label}</div>
    </div>
  )
}

/* ═══════════════════════════════════════
   Styles — Desktop-first dashboard
   ═══════════════════════════════════════ */

const css = {
  // Auth
  authWrap: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f2f5', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' },
  authCard: { background: '#fff', borderRadius: 16, padding: '48px 40px', width: 440, maxWidth: '90vw', boxShadow: '0 4px 24px rgba(0,0,0,0.08)' },
  authIcon: { width: 60, height: 60, borderRadius: 14, background: '#f0f2f5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#444', marginBottom: 6, marginTop: 18 },
  input: { width: '100%', padding: '12px 14px', border: '1.5px solid #e0e0e0', borderRadius: 10, fontSize: 15, outline: 'none', boxSizing: 'border-box', background: '#fafafa', transition: 'border .15s' },
  btn: { width: '100%', padding: 14, background: '#1B2A4A', color: '#fff', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: 'pointer', marginTop: 28 },
  errMsg: { color: '#dc2626', fontSize: 13, marginTop: 12, padding: '10px 14px', background: '#fef2f2', borderRadius: 8 },
  switchText: { textAlign: 'center', fontSize: 13, color: '#888', marginTop: 20 },
  switchLink: { background: 'none', border: 'none', color: '#1B2A4A', fontWeight: 600, cursor: 'pointer', fontSize: 13, textDecoration: 'underline' },

  // Shell
  shell: { display: 'flex', minHeight: '100vh', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', background: '#f0f2f5' },

  // Sidebar
  sidebar: { width: 260, background: '#111827', color: '#fff', display: 'flex', flexDirection: 'column', position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 100 },
  brand: { padding: '32px 24px 24px' },
  brandName: { fontSize: 17, fontWeight: 800, margin: 0, letterSpacing: -0.3 },
  brandSub: { fontSize: 10, color: '#6b7280', marginTop: 4, letterSpacing: 2, fontWeight: 500 },
  navList: { flex: 1, padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 2 },
  navItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '11px 16px', borderRadius: 8, border: 'none', background: 'transparent', color: '#9ca3af', fontSize: 14, fontWeight: 500, cursor: 'pointer', textAlign: 'left', width: '100%' },
  navActive: { background: 'rgba(27,42,74,0.6)', color: '#fff', fontWeight: 600 },
  sideFooter: { padding: '20px 20px 28px', borderTop: '1px solid #1f2937' },
  userInfo: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 },
  avatar: { width: 38, height: 38, borderRadius: '50%', background: '#1B2A4A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16, flexShrink: 0, color: '#fff' },
  userName: { fontSize: 14, fontWeight: 600 },
  userRole: { fontSize: 12, color: '#6b7280' },
  logoutBtn: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', padding: 0 },

  // Main area
  main: { flex: 1, marginLeft: 260, display: 'flex', flexDirection: 'column', minWidth: 0 },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 40px', background: '#fff', borderBottom: '1px solid #e5e7eb' },
  pageTitle: { fontSize: 24, fontWeight: 700, margin: 0, color: '#111' },
  headerSub: { fontSize: 13, color: '#9ca3af', marginTop: 2 },
  headerActions: { display: 'flex', alignItems: 'center', gap: 12 },
  periodGroup: { display: 'flex', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' },
  periodBtn: { padding: '8px 16px', border: 'none', borderRight: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontSize: 13, color: '#666', fontWeight: 500 },
  periodActive: { background: '#1B2A4A', color: '#fff' },
  actionBtn: { display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: '#1B2A4A', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  loading: { padding: 80, textAlign: 'center', color: '#aaa', fontSize: 16 },
  error: { margin: '24px 40px', padding: 16, color: '#dc2626', background: '#fef2f2', borderRadius: 10, fontSize: 14 },
  page: { padding: '32px 40px' },

  // Grids
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 },
  grid4: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24, marginBottom: 28 },
  grid5: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 20, marginBottom: 28 },

  // KPI card
  kpi: { background: '#fff', borderRadius: 14, padding: '28px 28px 24px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' },
  kpiLabel: { fontSize: 14, color: '#6b7280', fontWeight: 500, marginBottom: 8 },
  kpiValue: { fontSize: 36, fontWeight: 800, color: '#111', lineHeight: 1 },
  kpiSub: { fontSize: 13, color: '#9ca3af', marginTop: 12 },
  kpiIcon: { width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' },

  // Card
  card: { background: '#fff', borderRadius: 14, padding: '28px 32px', marginBottom: 24, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' },
  cardHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  cardTitle: { fontSize: 17, fontWeight: 700, margin: 0, color: '#111' },
  cardSub: { fontSize: 13, color: '#9ca3af' },

  // Chart
  chart: { display: 'flex', alignItems: 'flex-end', gap: 4, height: 200 },
  chartBar: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' },
  barTrack: { width: '100%', height: 170, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' },
  barFill: { width: '65%', background: 'linear-gradient(180deg, #1B2A4A, #3A5A8A)', borderRadius: '4px 4px 0 0', minHeight: 2, transition: 'height .3s' },
  barLabel: { fontSize: 10, color: '#aaa', marginTop: 6 },

  // Funnel
  funnelRow: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 },
  funnelLabel: { fontSize: 14, color: '#444', width: 160, flexShrink: 0, fontWeight: 500 },
  funnelTrack: { flex: 1, height: 28, background: '#f3f4f6', borderRadius: 6, overflow: 'hidden' },
  funnelFill: { height: '100%', borderRadius: 6, transition: 'width .3s' },
  funnelVal: { fontSize: 15, fontWeight: 700, width: 40, textAlign: 'right', flexShrink: 0 },
  funnelPct: { fontSize: 12, fontWeight: 600, width: 50, textAlign: 'right', flexShrink: 0 },

  // Distribution rows
  distRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #f5f5f5' },
  distLabel: { flex: 1, fontSize: 14, color: '#444', fontWeight: 500 },
  distTrack: { width: 140, height: 8, background: '#f3f4f6', borderRadius: 4, overflow: 'hidden', flexShrink: 0 },
  distFill: { height: '100%', background: '#1B2A4A', borderRadius: 4, transition: 'width .3s' },
  distVal: { fontSize: 14, fontWeight: 700, width: 70, textAlign: 'right', flexShrink: 0, color: '#333' },

  // Financial
  finGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 8 },
  finStat: { display: 'flex', alignItems: 'center', gap: 14, padding: '20px 18px', background: '#f9fafb', borderRadius: 12 },
  finVal: { fontSize: 20, fontWeight: 800, color: '#111' },
  finLabel: { fontSize: 12, color: '#888', marginTop: 2 },

  // Stat blocks
  statBlock: { textAlign: 'center', padding: 24, background: '#f9fafb', borderRadius: 12 },
  statNum: { fontSize: 32, fontWeight: 800, color: '#1B4965' },
  statLabel: { fontSize: 13, color: '#666', marginTop: 6 },

  // Table
  searchBar: { display: 'flex', alignItems: 'center', gap: 14, background: '#fff', borderRadius: 12, padding: '14px 22px', marginBottom: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' },
  searchInput: { flex: 1, border: 'none', outline: 'none', fontSize: 15, background: 'transparent', color: '#333' },
  searchCount: { fontSize: 13, color: '#9ca3af', whiteSpace: 'nowrap' },
  table: { background: '#fff', borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' },
  tableHead: { display: 'flex', padding: '16px 28px', background: '#f9fafb', fontSize: 12, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: '1px solid #e5e7eb' },
  tableRow: { display: 'flex', alignItems: 'center', padding: '16px 28px', borderBottom: '1px solid #f5f5f5', fontSize: 14, cursor: 'pointer', transition: 'background .1s' },
  expandedRow: { padding: '16px 28px 20px', background: '#f9fafb', borderBottom: '1px solid #e5e7eb' },
  expandGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px 32px', fontSize: 14, color: '#555' },

  // Tool cards
  toolCard: { background: '#fff', borderRadius: 14, padding: '24px 24px 20px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' },
  toolName: { fontSize: 15, fontWeight: 700, color: '#111', marginBottom: 18 },
  toolStats: { display: 'flex', gap: 24 },
  toolNum: { fontSize: 26, fontWeight: 800, color: '#111' },
  toolSub: { fontSize: 11, color: '#9ca3af', marginTop: 2 },

  // Feed
  feedRow: { display: 'flex', alignItems: 'flex-start', gap: 14, padding: '12px 0', borderBottom: '1px solid #f5f5f5' },
  feedDot: { width: 8, height: 8, borderRadius: '50%', marginTop: 6, flexShrink: 0 },
  feedTime: { fontSize: 12, color: '#bbb', flexShrink: 0, whiteSpace: 'nowrap' },

  empty: { color: '#aaa', fontSize: 15, textAlign: 'center', padding: '40px 0' },
}
