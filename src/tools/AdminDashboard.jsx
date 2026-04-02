import { useState, useEffect, useCallback } from 'react'
import { Users, Activity, Wallet, Megaphone, TrendingUp, RefreshCw, Download, LogOut, Shield, Target, Zap, ChevronDown, ChevronUp, Search, ArrowUpRight, ArrowDownRight, BarChart3, UserCheck, Lightbulb } from 'lucide-react'
import { supabase } from './supabaseClient'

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
  const [activeTab, setActiveTab] = useState('overview')
  const [searchUser, setSearchUser] = useState('')
  const [expandedUser, setExpandedUser] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) loadProfile(session.user.id)
      else setAuthLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) loadProfile(session.user.id)
      else { setProfile(null); setAuthLoading(false) }
    })
    return () => subscription.unsubscribe()
  }, [])

  const loadProfile = async (userId) => {
    const { data } = await supabase.from('admin_profiles').select('*').eq('user_id', userId).single()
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
    const { data, error } = await supabase.from('admin_profiles').insert([{ user_id: session.user.id, full_name: fd.get('full_name'), role: fd.get('role'), organisation: fd.get('organisation'), phone: fd.get('phone'), created_at: new Date().toISOString() }]).select().single()
    if (error) setAuthError(error.message)
    else setProfile(data)
    setAuthLoading(false)
  }

  const handleLogout = async () => { await supabase.auth.signOut(); setSession(null); setProfile(null); setEvents([]); setAuthView('login') }

  const fetchEvents = useCallback(async () => {
    if (!session) return; setLoading(true); setError(null)
    try {
      let query = supabase.from('events').select('*').order('timestamp', { ascending: false }).limit(10000)
      if (period === 'today') query = query.gte('timestamp', new Date().toISOString().split('T')[0])
      else if (period === 'week') query = query.gte('timestamp', new Date(Date.now() - 7 * 86400000).toISOString())
      else if (period === 'month') query = query.gte('timestamp', new Date(Date.now() - 30 * 86400000).toISOString())
      const { data, error } = await query
      if (error) throw error
      setEvents(data || []); setLastRefresh(new Date())
    } catch (err) { setError(err.message) } finally { setLoading(false) }
  }, [session, period])

  useEffect(() => { if (session && profile) fetchEvents() }, [session, profile, fetchEvents])

  // ─── AUTH ───
  if (authLoading && !session) return <div style={S.authWrap}><div style={S.authCard}><p style={{ textAlign: 'center', color: '#666' }}>Loading...</p></div></div>

  if (!session) return (
    <div style={S.authWrap}>
      <div style={S.authCard}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={S.authIcon}><Shield size={28} color="#1B2A4A" /></div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Admin Dashboard</h1>
          <p style={{ fontSize: 14, color: '#888', margin: 0 }}>Analytics Dashboard</p>
        </div>
        {authView === 'login' ? (
          <form onSubmit={handleLogin}>
            <label style={S.lbl}>Email</label><input name="email" type="email" required placeholder="admin@example.com" style={S.inp} />
            <label style={S.lbl}>Password</label><input name="password" type="password" required placeholder="Your password" style={S.inp} />
            {authError && <p style={S.err}>{authError}</p>}
            <button type="submit" style={S.authBtn}>{authLoading ? 'Signing in...' : 'Sign In'}</button>
            <p style={S.sw}>No account? <button type="button" onClick={() => { setAuthView('signup'); setAuthError(null) }} style={S.swLink}>Create Account</button></p>
          </form>
        ) : (
          <form onSubmit={handleSignup}>
            <label style={S.lbl}>Email</label><input name="email" type="email" required placeholder="admin@example.com" style={S.inp} />
            <label style={S.lbl}>Password</label><input name="password" type="password" required minLength={6} placeholder="Min 6 characters" style={S.inp} />
            {authError && <p style={S.err}>{authError}</p>}
            <button type="submit" style={S.authBtn}>{authLoading ? 'Creating...' : 'Create Account'}</button>
            <p style={S.sw}>Have an account? <button type="button" onClick={() => { setAuthView('login'); setAuthError(null) }} style={S.swLink}>Sign In</button></p>
          </form>
        )}
      </div>
    </div>
  )

  if (!profile) return (
    <div style={S.authWrap}>
      <div style={S.authCard}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={S.authIcon}><Users size={28} color="#1B2A4A" /></div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Set Up Your Profile</h1>
          <p style={{ fontSize: 14, color: '#888', margin: 0 }}>Complete your profile to access analytics</p>
        </div>
        <form onSubmit={handleProfileSetup}>
          <label style={S.lbl}>Full Name</label><input name="full_name" required placeholder="e.g. Mary Ndinda" style={S.inp} />
          <label style={S.lbl}>Role</label>
          <select name="role" required style={S.inp}>
            <option value="">Select your role</option>
            <option value="project_lead">Project Lead</option>
            <option value="project_manager">Project Manager</option>
            <option value="m_and_e">Monitoring & Evaluation</option>
            <option value="partner_admin">Partner Admin</option>
            <option value="facilitator">Field Facilitator</option>
            <option value="tech_admin">Tech Admin</option>
          </select>
          <label style={S.lbl}>Organisation</label><input name="organisation" required placeholder="e.g. My Organisation" style={S.inp} />
          <label style={S.lbl}>Phone</label><input name="phone" type="tel" placeholder="+254712345678" style={S.inp} />
          {authError && <p style={S.err}>{authError}</p>}
          <button type="submit" style={S.authBtn}>{authLoading ? 'Saving...' : 'Complete Setup'}</button>
        </form>
      </div>
    </div>
  )

  // ─── ANALYTICS ───
  const regs = events.filter(e => e.event === 'registration')
  const uids = [...new Set(events.map(e => e.user_id).filter(Boolean))]
  const opens = events.filter(e => e.event === 'tool_open')
  const txns = events.filter(e => e.event === 'transaction')
  const custs = events.filter(e => e.event === 'customer_added')
  const sales = events.filter(e => e.event === 'sale_recorded')
  const checks = events.filter(e => e.event === 'checklist_item')
  const fsps = events.filter(e => e.event === 'fsp_viewed')

  const toolMap = opens.reduce((a, e) => { a[e.tool] = (a[e.tool] || 0) + 1; return a }, {})
  const TC = { home: '#1B2A4A', money: '#1B2A4A', customers: '#E8913A', credit: '#1B4965', insights: '#E8913A' }
  const TN = { home: 'Home', money: 'Money Tracker', customers: 'My Customers', credit: 'Credit Score', insights: 'Smart Insights' }
  const locMap = regs.reduce((a, e) => { a[e.location || '?'] = (a[e.location || '?'] || 0) + 1; return a }, {})
  const btMap = regs.reduce((a, e) => { a[e.business_type || '?'] = (a[e.business_type || '?'] || 0) + 1; return a }, {})
  const BT = { food: 'Food Shop/Stall', general_shop: 'General Shop', services: 'Services', food_making: 'Food Making', farming: 'Farming', crafts: 'Crafts', other: 'Other' }

  const daily = {}; for (let i = 29; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); daily[d.toISOString().split('T')[0]] = 0 }
  events.forEach(e => { const k = e.timestamp?.split('T')[0]; if (k in daily) daily[k]++ })
  const maxD = Math.max(...Object.values(daily), 1)

  const weekRegs = {}; for (let i = 11; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i * 7); weekRegs[d.toISOString().split('T')[0].slice(5)] = 0 }
  regs.forEach(e => { const d = new Date(e.timestamp); const w = new Date(d); w.setDate(d.getDate() - d.getDay()); const k = w.toISOString().split('T')[0].slice(5); if (k in weekRegs) weekRegs[k]++ })

  const usersOf = t => new Set(opens.filter(e => e.tool === t).map(e => e.user_id)).size
  const funnel = [
    { l: 'Registered', v: regs.length, c: '#1B2A4A' },
    { l: 'Used Money Tracker', v: usersOf('money'), c: '#3A5A8A' },
    { l: 'Recorded Transaction', v: new Set(txns.map(e => e.user_id)).size, c: '#1B4965' },
    { l: 'Added Customer', v: new Set(custs.map(e => e.user_id)).size, c: '#E8913A' },
    { l: 'Used Credit Score', v: usersOf('credit'), c: '#1B4965' },
    { l: 'Viewed Insights', v: usersOf('insights'), c: '#E8913A' },
  ]
  const maxF = Math.max(...funnel.map(f => f.v), 1)

  // Per-user data
  const uMap = {}
  events.forEach(e => {
    if (!e.user_id) return
    if (!uMap[e.user_id]) uMap[e.user_id] = { id: e.user_id, name: '', biz: '', type: '', loc: '', evts: [], tools: new Set(), first: e.timestamp, last: e.timestamp }
    const u = uMap[e.user_id]; u.evts.push(e)
    if (e.tool) u.tools.add(e.tool)
    if (e.user_name) u.name = e.user_name; if (e.business_name) u.biz = e.business_name
    if (e.location) u.loc = e.location; if (e.business_type) u.type = e.business_type
    if (e.timestamp < u.first) u.first = e.timestamp; if (e.timestamp > u.last) u.last = e.timestamp
  })
  let uList = Object.values(uMap).sort((a, b) => b.evts.length - a.evts.length)
  if (searchUser) { const q = searchUser.toLowerCase(); uList = uList.filter(u => (u.name + u.biz + u.loc).toLowerCase().includes(q)) }

  const totalIn = txns.filter(e => e.type === 'income').reduce((s, e) => s + (Number(e.amount) || 0), 0)
  const totalOut = txns.filter(e => e.type === 'expense').reduce((s, e) => s + (Number(e.amount) || 0), 0)

  const health = {
    reach: Math.min(regs.length / 50 * 100, 100),
    engage: uids.length > 0 ? Math.min((txns.length + custs.length + sales.length) / (uids.length * 3) * 100, 100) : 0,
    adopt: uids.length > 0 ? Object.keys(toolMap).length / 5 * 100 : 0,
    depth: uids.length > 0 ? Math.min((checks.length + fsps.length) / (uids.length * 2) * 100, 100) : 0,
  }
  const hScore = Math.round((health.reach + health.engage + health.adopt + health.depth) / 4)

  const exportCSV = () => {
    const cols = ['event','user_id','user_name','business_name','business_type','location','tool','type','amount','category','timestamp']
    const csv = [cols.join(','), ...events.map(e => cols.map(c => JSON.stringify(e[c] ?? '')).join(','))].join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `analytics-${period}-${new Date().toISOString().split('T')[0]}.csv`; a.click()
  }

  const RL = { project_lead: 'Project Lead', project_manager: 'Project Manager', m_and_e: 'M&E', partner_admin: 'Partner Admin', facilitator: 'Facilitator', tech_admin: 'Tech Admin', programme_lead: 'Project Lead', programme_manager: 'Project Manager' }
  const EL = { registration: 'Registered', tool_open: 'Opened', transaction: 'Transaction', customer_added: 'Customer added', sale_recorded: 'Sale', checklist_item: 'Checklist', fsp_viewed: 'Viewed lender', stock_added: 'Added stock', insight_viewed: 'Viewed insight' }
  const fmt = n => n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n)
  const cur = n => Number(n).toLocaleString()
  const ago = ts => { if (!ts) return '—'; const d = Math.floor((Date.now() - new Date(ts)) / 86400000); return d === 0 ? 'Today' : d === 1 ? 'Yesterday' : d + 'd ago' }

  const tabs = [
    { id: 'overview', icon: BarChart3, label: 'Overview' },
    { id: 'users', icon: Users, label: 'Users' },
    { id: 'engagement', icon: Target, label: 'Engagement' },
    { id: 'tools', icon: Zap, label: 'Tools' },
    { id: 'feed', icon: Activity, label: 'Activity Feed' },
  ]

  return (
    <div style={S.page}>
      {/* SIDEBAR */}
      <aside style={S.side}>
        <div style={S.sTop}><h1 style={S.sLogo}>Digital Business Tool</h1><p style={S.sSub}>ANALYTICS</p></div>
        <nav style={S.sNav}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)} style={{ ...S.sItem, ...(activeTab === t.id ? S.sItemOn : {}) }}>
              <t.icon size={18} /> {t.label}
            </button>
          ))}
        </nav>
        <div style={S.sFoot}>
          <div style={S.sProfile}>
            <div style={S.sAvatar}>{profile.full_name?.[0]}</div>
            <div><div style={S.sName}>{profile.full_name}</div><div style={S.sRole}>{RL[profile.role] || profile.role} · {profile.organisation}</div></div>
          </div>
          <button onClick={handleLogout} style={S.sLogout}><LogOut size={14} /> Sign out</button>
        </div>
      </aside>

      {/* MAIN */}
      <main style={S.main}>
        <header style={S.topBar}>
          <div>
            <h2 style={S.pTitle}>{{ overview:'Dashboard Overview', users:'User Directory', engagement:'Engagement Analytics', tools:'Tool Performance', feed:'Activity Feed' }[activeTab]}</h2>
            <p style={S.pSub}>Digital Business Tool{lastRefresh ? ` · ${lastRefresh.toLocaleTimeString()}` : ''}</p>
          </div>
          <div style={S.topActs}>
            <div style={S.pRow}>
              {['today','week','month','all'].map(p => (
                <button key={p} onClick={() => setPeriod(p)} style={{ ...S.pBtn, ...(period === p ? S.pBtnOn : {}) }}>
                  {{ today:'Today', week:'7 Days', month:'30 Days', all:'All Time' }[p]}
                </button>
              ))}
            </div>
            <button onClick={fetchEvents} style={S.actBtn}><RefreshCw size={14} /> Refresh</button>
            <button onClick={exportCSV} style={{ ...S.actBtn, background: '#1B4965' }}><Download size={14} /> Export CSV</button>
          </div>
        </header>

        {loading && <div style={{ padding: 60, textAlign: 'center', color: '#888' }}>Loading analytics...</div>}
        {error && <div style={{ margin: 32, padding: 16, color: '#dc2626', background: '#fef2f2', borderRadius: 8 }}>Error: {error}</div>}

        <div style={S.content}>

          {/* ═══ OVERVIEW ═══ */}
          {activeTab === 'overview' && <>
            {/* KPI row — 4 big cards */}
            <div style={S.kpiRow}>
              <div style={S.kpi}><div style={S.kpiTop}><div style={{ ...S.kpiDot, background: '#1B2A4A' }} /><span style={S.kpiLabel}>Total Users</span></div><div style={S.kpiVal}>{fmt(regs.length)}</div><div style={S.kpiSub}>{uids.length} active ({regs.length ? Math.round(uids.length / regs.length * 100) : 0}%)</div></div>
              <div style={S.kpi}><div style={S.kpiTop}><div style={{ ...S.kpiDot, background: '#1B4965' }} /><span style={S.kpiLabel}>Transactions</span></div><div style={S.kpiVal}>{fmt(txns.length)}</div><div style={S.kpiSub}>{cur(totalIn)} income · {cur(totalOut)} expenses</div></div>
              <div style={S.kpi}><div style={S.kpiTop}><div style={{ ...S.kpiDot, background: '#E8913A' }} /><span style={S.kpiLabel}>Customers Added</span></div><div style={S.kpiVal}>{fmt(custs.length)}</div><div style={S.kpiSub}>{sales.length} sales recorded</div></div>
              <div style={S.kpi}><div style={S.kpiTop}><div style={{ ...S.kpiDot, background: '#6B21A8' }} /><span style={S.kpiLabel}>Total Events</span></div><div style={S.kpiVal}>{fmt(events.length)}</div><div style={S.kpiSub}>{period === 'all' ? 'all time' : 'in period'}</div></div>
            </div>

            {/* Daily Activity — full width chart */}
            <div style={S.card}>
              <div style={S.cHead}><h3 style={S.cTitle}>Daily Activity</h3><span style={S.cSub}>Last 30 days · {events.length} events total</span></div>
              <div style={S.chart}>
                {Object.entries(daily).map(([d, c]) => (
                  <div key={d} style={S.chartCol} title={`${d}: ${c}`}>
                    <div style={S.chartBW}><div style={{ ...S.chartB, height: `${(c / maxD) * 100}%` }} /></div>
                    <span style={S.chartL}>{d.slice(8)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Health + Financial — side by side */}
            <div style={S.row3}>
              <div style={{ ...S.card, marginBottom: 0 }}>
                <h3 style={S.cTitle}>Health Score</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 32, marginTop: 16 }}>
                  <svg viewBox="0 0 100 100" width="140" height="140" style={{ flexShrink: 0 }}>
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#eee" strokeWidth="8" />
                    <circle cx="50" cy="50" r="42" fill="none" stroke={hScore >= 60 ? '#1B2A4A' : hScore >= 30 ? '#E8913A' : '#dc2626'} strokeWidth="8" strokeDasharray={`${hScore * 2.64} 264`} strokeLinecap="round" transform="rotate(-90 50 50)" />
                    <text x="50" y="46" textAnchor="middle" fontSize="24" fontWeight="800" fill="#1a1a1a">{hScore}</text>
                    <text x="50" y="62" textAnchor="middle" fontSize="10" fill="#888">/ 100</text>
                  </svg>
                  <div style={{ flex: 1 }}>
                    {[['Reach', health.reach],['Engagement', health.engage],['Tool Adoption', health.adopt],['Depth', health.depth]].map(([l, v]) => (
                      <div key={l} style={S.hRow}>
                        <span style={S.hLabel}>{l}</span>
                        <div style={S.hBar}><div style={{ ...S.hBarF, width: `${v}%`, background: v >= 60 ? '#1B2A4A' : v >= 30 ? '#E8913A' : '#dc2626' }} /></div>
                        <span style={S.hVal}>{Math.round(v)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div style={{ ...S.card, marginBottom: 0 }}>
                <h3 style={S.cTitle}>Financial Summary</h3>
                <div style={{ display: 'flex', gap: 24, marginTop: 20 }}>
                  <div style={S.finBlock}><ArrowUpRight size={24} color="#1B2A4A" /><div style={S.finBigVal}>{cur(totalIn)}</div><div style={S.finBigLabel}>Total Income</div></div>
                  <div style={S.finBlock}><ArrowDownRight size={24} color="#dc2626" /><div style={S.finBigVal}>{cur(totalOut)}</div><div style={S.finBigLabel}>Total Expenses</div></div>
                  <div style={S.finBlock}><TrendingUp size={24} color="#1B4965" /><div style={S.finBigVal}>{cur(totalIn - totalOut)}</div><div style={S.finBigLabel}>Net Profit</div></div>
                </div>
              </div>
              <div style={{ ...S.card, marginBottom: 0 }}>
                <h3 style={S.cTitle}>Credit & Insights</h3>
                <div style={{ display: 'flex', gap: 24, marginTop: 20 }}>
                  <div style={S.finBlock}><TrendingUp size={24} color="#1B4965" /><div style={S.finBigVal}>{checks.filter(e => e.completed).length}</div><div style={S.finBigLabel}>Checklist Done</div></div>
                  <div style={S.finBlock}><Target size={24} color="#E8913A" /><div style={S.finBigVal}>{fsps.length}</div><div style={S.finBigLabel}>Lender Views</div></div>
                  <div style={S.finBlock}><Lightbulb size={24} color="#E8913A" /><div style={S.finBigVal}>{usersOf('insights')}</div><div style={S.finBigLabel}>Used Insights</div></div>
                </div>
              </div>
            </div>

            {/* Funnel + Geography */}
            <div style={S.r2}>
              <div style={S.card}>
                <h3 style={S.cTitle}>User Journey Funnel</h3>
                <p style={{ fontSize: 13, color: '#888', marginBottom: 20 }}>How users progress through key actions</p>
                {funnel.map((f, i) => (
                  <div key={i} style={S.fRow}>
                    <span style={S.fLabel}>{f.l}</span>
                    <div style={S.fBarW}><div style={{ ...S.fBar, width: `${(f.v / maxF) * 100}%`, background: f.c }} /></div>
                    <span style={S.fVal}>{f.v}</span>
                    {i > 0 && funnel[i - 1].v > 0 && <span style={{ ...S.fPct, color: f.v / funnel[i - 1].v >= 0.5 ? '#1B2A4A' : '#dc2626' }}>{Math.round(f.v / funnel[i - 1].v * 100)}%</span>}
                  </div>
                ))}
              </div>
              <div style={S.card}>
                <h3 style={S.cTitle}>Geographic Distribution</h3>
                <div style={S.dList}>
                  {Object.entries(locMap).sort((a, b) => b[1] - a[1]).map(([l, c]) => (
                    <div key={l} style={S.dRow}>
                      <span style={S.dLabel}>{l}</span>
                      <div style={S.dBarW}><div style={{ ...S.dBar, width: `${(c / Math.max(...Object.values(locMap))) * 100}%` }} /></div>
                      <span style={S.dVal}>{c} <span style={{ color: '#aaa', fontWeight: 400 }}>({regs.length ? Math.round(c / regs.length * 100) : 0}%)</span></span>
                    </div>
                  ))}
                  {!Object.keys(locMap).length && <p style={S.empty}>No registrations yet</p>}
                </div>
                <div style={{ borderTop: '1px solid #eee', marginTop: 20, paddingTop: 20 }}>
                  <h4 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 12px' }}>By Business Type</h4>
                  {Object.entries(btMap).sort((a, b) => b[1] - a[1]).map(([b, c]) => (
                    <div key={b} style={S.dRow}><span style={S.dLabel}>{BT[b] || b}</span><span style={S.dVal}>{c}</span></div>
                  ))}
                </div>
              </div>
            </div>
          </>}

          {/* ═══ USERS ═══ */}
          {activeTab === 'users' && <>
            <div style={S.searchBar}><Search size={18} color="#888" /><input value={searchUser} onChange={e => setSearchUser(e.target.value)} placeholder="Search by name, business, or location..." style={S.searchInp} /><span style={{ fontSize: 12, color: '#888' }}>{uList.length} users</span></div>
            <div style={S.tbl}>
              <div style={S.tblH}>
                <span style={{ flex: 2 }}>User</span><span style={{ flex: 2 }}>Business</span><span style={{ flex: 1.2 }}>Location</span>
                <span style={{ flex: 0.8, textAlign: 'center' }}>Events</span><span style={{ flex: 0.8, textAlign: 'center' }}>Tools</span><span style={{ flex: 1 }}>Last Active</span><span style={{ width: 32 }}></span>
              </div>
              {uList.slice(0, 100).map(u => (
                <div key={u.id}>
                  <div style={S.tblRow} onClick={() => setExpandedUser(expandedUser === u.id ? null : u.id)}>
                    <span style={{ flex: 2, fontWeight: 600, color: '#1a1a1a' }}>{u.name || u.id.slice(0, 10)}</span>
                    <span style={{ flex: 2, color: '#555' }}>{u.biz}</span>
                    <span style={{ flex: 1.2, color: '#777' }}>{u.loc}</span>
                    <span style={{ flex: 0.8, textAlign: 'center', fontWeight: 700 }}>{u.evts.length}</span>
                    <span style={{ flex: 0.8, textAlign: 'center' }}>{u.tools.size}<span style={{ color: '#aaa' }}>/5</span></span>
                    <span style={{ flex: 1, color: '#888' }}>{ago(u.last)}</span>
                    <span style={{ width: 32, color: '#bbb' }}>{expandedUser === u.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</span>
                  </div>
                  {expandedUser === u.id && (
                    <div style={S.uDet}>
                      <div style={S.uGrid}>
                        <div><strong>Type:</strong> {BT[u.type] || u.type || '—'}</div>
                        <div><strong>First seen:</strong> {new Date(u.first).toLocaleDateString()}</div>
                        <div><strong>Transactions:</strong> {u.evts.filter(e => e.event === 'transaction').length}</div>
                        <div><strong>Customers:</strong> {u.evts.filter(e => e.event === 'customer_added').length}</div>
                        <div><strong>Checklist done:</strong> {u.evts.filter(e => e.event === 'checklist_item' && e.completed).length}</div>
                        <div><strong>Lenders viewed:</strong> {u.evts.filter(e => e.event === 'fsp_viewed').length}</div>
                      </div>
                      <div style={{ marginTop: 8, fontSize: 13, color: '#555' }}><strong>Tools used:</strong> {[...u.tools].map(t => TN[t] || t).join(', ') || 'None'}</div>
                    </div>
                  )}
                </div>
              ))}
              {!uList.length && <p style={S.empty}>No users found</p>}
            </div>
          </>}

          {/* ═══ ENGAGEMENT ═══ */}
          {activeTab === 'engagement' && <>
            <div style={S.r2}>
              <div style={S.card}>
                <h3 style={S.cTitle}>Engagement Funnel</h3>
                <p style={{ fontSize: 12, color: '#888', marginBottom: 16 }}>Conversion at each stage</p>
                {funnel.map((f, i) => (
                  <div key={i} style={S.fRow}>
                    <span style={{ ...S.fLabel, width: 160 }}>{f.l}</span>
                    <div style={S.fBarW}><div style={{ ...S.fBar, width: `${(f.v / maxF) * 100}%`, background: f.c }} /></div>
                    <span style={S.fVal}>{f.v}</span>
                    {i > 0 && funnel[i - 1].v > 0 && <span style={{ ...S.fPct, color: f.v / funnel[i - 1].v >= 0.5 ? '#1B2A4A' : '#dc2626' }}>{Math.round(f.v / funnel[i - 1].v * 100)}% conv.</span>}
                  </div>
                ))}
              </div>
              <div style={S.card}>
                <h3 style={S.cTitle}>Weekly Registrations</h3>
                <div style={{ ...S.chart, height: 160, marginTop: 16 }}>
                  {Object.entries(weekRegs).map(([w, c]) => (
                    <div key={w} style={S.chartCol} title={`${w}: ${c}`}>
                      <div style={S.chartBW}><div style={{ ...S.chartB, height: `${(c / Math.max(...Object.values(weekRegs), 1)) * 100}%`, background: '#1B4965' }} /></div>
                      <span style={S.chartL}>{w}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div style={S.card}>
              <h3 style={S.cTitle}>Financial Summary</h3>
              <div style={S.finRow}>
                <div style={S.finC}><ArrowUpRight size={22} color="#1B2A4A" /><div><div style={S.finV}>{cur(totalIn)}</div><div style={S.finL}>Total Income Recorded</div></div></div>
                <div style={S.finC}><ArrowDownRight size={22} color="#dc2626" /><div><div style={S.finV}>{cur(totalOut)}</div><div style={S.finL}>Total Expenses Recorded</div></div></div>
                <div style={S.finC}><TrendingUp size={22} color="#1B4965" /><div><div style={S.finV}>{cur(totalIn - totalOut)}</div><div style={S.finL}>Net Profit Tracked</div></div></div>
                <div style={S.finC}><Wallet size={22} color="#6B21A8" /><div><div style={S.finV}>{txns.length}</div><div style={S.finL}>Total Transactions</div></div></div>
              </div>
            </div>
          </>}

          {/* ═══ TOOLS ═══ */}
          {activeTab === 'tools' && <>
            <div style={S.toolGrid}>
              {['home','money','customers','credit','insights'].map(t => {
                const o = toolMap[t] || 0, u = new Set(opens.filter(e => e.tool === t).map(e => e.user_id)).size
                return (
                  <div key={t} style={{ ...S.toolC, borderTop: `4px solid ${TC[t] || '#1B2A4A'}` }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 14px' }}>{TN[t] || t}</h3>
                    <div style={{ display: 'flex', gap: 20 }}>
                      <div><div style={{ fontSize: 24, fontWeight: 700 }}>{o}</div><div style={{ fontSize: 11, color: '#888' }}>opens</div></div>
                      <div><div style={{ fontSize: 24, fontWeight: 700 }}>{u}</div><div style={{ fontSize: 11, color: '#888' }}>users</div></div>
                      <div><div style={{ fontSize: 24, fontWeight: 700 }}>{u > 0 ? (o / u).toFixed(1) : '0'}</div><div style={{ fontSize: 11, color: '#888' }}>avg/user</div></div>
                    </div>
                  </div>
                )
              })}
            </div>
            <div style={S.r2}>
              <div style={S.card}>
                <h3 style={S.cTitle}>Tool Usage Share</h3>
                {Object.entries(toolMap).sort((a, b) => b[1] - a[1]).map(([t, c]) => {
                  const tot = Object.values(toolMap).reduce((s, v) => s + v, 0)
                  return (
                    <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                      <span style={{ width: 110, fontSize: 13, fontWeight: 500 }}>{TN[t] || t}</span>
                      <div style={S.bTrack}><div style={{ ...S.bFill, width: `${(c / Math.max(...Object.values(toolMap))) * 100}%`, background: TC[t] || '#1B2A4A' }} /></div>
                      <span style={{ fontSize: 13, fontWeight: 600, width: 80, textAlign: 'right' }}>{c} ({Math.round(c / tot * 100)}%)</span>
                    </div>
                  )
                })}
              </div>
              <div style={S.card}>
                <h3 style={S.cTitle}>Credit Score Details</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 12 }}>
                  <div style={S.lStat}><div style={S.lVal}>{checks.filter(e => e.completed).length}</div><div>Checklist items done</div></div>
                  <div style={S.lStat}><div style={S.lVal}>{new Set(checks.map(e => e.user_id)).size}</div><div>Users on checklist</div></div>
                  <div style={S.lStat}><div style={S.lVal}>{fsps.length}</div><div>Lender views</div></div>
                  <div style={S.lStat}><div style={S.lVal}>{new Set(fsps.map(e => e.user_id)).size}</div><div>Users explored lenders</div></div>
                </div>
              </div>
            </div>
          </>}

          {/* ═══ FEED ═══ */}
          {activeTab === 'feed' && (
            <div style={S.card}>
              <div style={S.cHead}><h3 style={S.cTitle}>Live Activity Feed</h3><span style={S.cSub}>{events.length} events</span></div>
              <div style={{ maxHeight: 700, overflowY: 'auto' }}>
                {events.slice(0, 200).map((e, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 0', borderBottom: '1px solid #f5f5f5' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: TC[e.tool] || '#1B2A4A', marginTop: 6, flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <span style={{ fontSize: 13, color: '#333' }}>
                        <strong>{e.user_name || e.user_id?.slice(0, 10) || 'User'}</strong> {EL[e.event] || e.event}
                        {e.tool && <span style={{ color: TC[e.tool] || '#1B2A4A', fontWeight: 600 }}> {TN[e.tool] || e.tool}</span>}
                        {e.amount && ` — ${cur(e.amount)}`}
                      </span>
                    </div>
                    <span style={{ fontSize: 11, color: '#aaa', flexShrink: 0 }}>{e.timestamp ? new Date(e.timestamp).toLocaleString() : ''}</span>
                  </div>
                ))}
                {!events.length && <p style={S.empty}>No events yet. Activity will appear as users use the app.</p>}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function MC({ icon: I, label, value, color, sub }) {
  return (
    <div style={S.mc}>
      <div style={{ ...S.mcI, background: color + '12' }}><I size={18} color={color} /></div>
      <div style={S.mcV}>{value}</div>
      <div style={S.mcL}>{label}</div>
      {sub && <div style={S.mcS}>{sub}</div>}
    </div>
  )
}

const S = {
  // Auth
  authWrap: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #E8EDF3 0%, #e3f2fd 100%)', padding: 20, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' },
  authCard: { background: '#fff', borderRadius: 16, padding: '40px 32px', width: '100%', maxWidth: 420, boxShadow: '0 4px 24px rgba(0,0,0,0.08)' },
  authIcon: { width: 56, height: 56, borderRadius: 14, background: '#E8EDF3', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' },
  lbl: { display: 'block', fontSize: 13, fontWeight: 600, color: '#444', marginBottom: 6, marginTop: 16 },
  inp: { width: '100%', padding: '12px 14px', border: '1px solid #ddd', borderRadius: 10, fontSize: 15, outline: 'none', boxSizing: 'border-box', background: '#fafafa' },
  authBtn: { width: '100%', padding: 14, background: '#1B2A4A', color: '#fff', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: 'pointer', marginTop: 24 },
  err: { color: '#dc2626', fontSize: 13, marginTop: 12, padding: '8px 12px', background: '#fef2f2', borderRadius: 8 },
  sw: { textAlign: 'center', fontSize: 13, color: '#888', marginTop: 16 },
  swLink: { background: 'none', border: 'none', color: '#1B2A4A', fontWeight: 600, cursor: 'pointer', fontSize: 13, textDecoration: 'underline' },

  // Layout
  page: { display: 'flex', minHeight: '100vh', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', background: '#f0f2f5' },
  side: { width: 250, background: '#1a1a2e', color: '#fff', display: 'flex', flexDirection: 'column', position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 10 },
  sTop: { padding: '28px 24px 20px' },
  sLogo: { fontSize: 18, fontWeight: 800, margin: 0, color: '#fff' },
  sSub: { fontSize: 10, color: '#7f8fa4', marginTop: 4, letterSpacing: 2 },
  sNav: { flex: 1, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 4 },
  sItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10, border: 'none', background: 'transparent', color: '#9ca3af', fontSize: 14, cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'background .15s' },
  sItemOn: { background: '#1B2A4A', color: '#fff' },
  sFoot: { padding: '16px 20px 24px', borderTop: '1px solid #2a2a3e' },
  sProfile: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 },
  sAvatar: { width: 36, height: 36, borderRadius: '50%', background: '#1B2A4A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 15, flexShrink: 0 },
  sName: { fontSize: 14, fontWeight: 600 },
  sRole: { fontSize: 11, color: '#7f8fa4' },
  sLogout: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', padding: 0 },

  // Main area
  main: { flex: 1, marginLeft: 250, display: 'flex', flexDirection: 'column', minWidth: 0 },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 40px', background: '#fff', borderBottom: '1px solid #e5e7eb', gap: 16 },
  pTitle: { fontSize: 22, fontWeight: 700, margin: 0, color: '#111' },
  pSub: { fontSize: 13, color: '#888', marginTop: 2 },
  topActs: { display: 'flex', alignItems: 'center', gap: 10 },
  pRow: { display: 'flex', gap: 4, marginRight: 12 },
  pBtn: { padding: '8px 16px', border: '1px solid #d1d5db', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 13, color: '#555', fontWeight: 500 },
  pBtnOn: { background: '#1B2A4A', color: '#fff', borderColor: '#1B2A4A' },
  actBtn: { display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#1B2A4A', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  content: { padding: '32px 40px', flex: 1, minWidth: 0 },

  // KPI row
  kpiRow: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 28 },
  kpi: { background: '#fff', borderRadius: 12, padding: '24px 28px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  kpiTop: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 },
  kpiDot: { width: 10, height: 10, borderRadius: '50%' },
  kpiLabel: { fontSize: 14, color: '#666', fontWeight: 500 },
  kpiVal: { fontSize: 36, fontWeight: 800, color: '#111', lineHeight: 1, marginBottom: 6 },
  kpiSub: { fontSize: 13, color: '#999' },

  // Health
  hRow: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 },
  hLabel: { fontSize: 13, color: '#555', width: 100 },
  hBar: { flex: 1, height: 8, background: '#eee', borderRadius: 4, overflow: 'hidden' },
  hBarF: { height: '100%', borderRadius: 4 },
  hVal: { fontSize: 13, fontWeight: 700, width: 40, textAlign: 'right' },

  // Financial blocks
  finBlock: { flex: 1, textAlign: 'center', padding: '16px 8px', background: '#f8f9fa', borderRadius: 10 },
  finBigVal: { fontSize: 22, fontWeight: 800, color: '#111', margin: '8px 0 4px' },
  finBigLabel: { fontSize: 12, color: '#888' },

  // Cards
  card: { background: '#fff', borderRadius: 12, padding: '28px 32px', marginBottom: 28, boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  cHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  cTitle: { fontSize: 16, fontWeight: 700, margin: 0, color: '#111' },
  cSub: { fontSize: 13, color: '#888' },
  r2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28, marginBottom: 28 },
  row3: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 28, marginBottom: 28 },

  // Chart
  chart: { display: 'flex', alignItems: 'flex-end', gap: 4, height: 180, marginTop: 8 },
  chartCol: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' },
  chartBW: { width: '100%', height: 150, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' },
  chartB: { width: '70%', background: 'linear-gradient(180deg, #1B2A4A, #3A5A8A)', borderRadius: '4px 4px 0 0', minHeight: 2 },
  chartL: { fontSize: 10, color: '#999', marginTop: 6 },

  // Funnel
  fRow: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 },
  fLabel: { fontSize: 14, color: '#444', width: 160, flexShrink: 0 },
  fBarW: { flex: 1, height: 28, background: '#f0f0f0', borderRadius: 6, overflow: 'hidden' },
  fBar: { height: '100%', borderRadius: 6 },
  fVal: { fontSize: 15, fontWeight: 700, width: 40, textAlign: 'right', flexShrink: 0 },
  fPct: { fontSize: 12, width: 55, textAlign: 'right', flexShrink: 0 },

  // Distribution
  dList: {},
  dRow: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid #f5f5f5' },
  dLabel: { flex: 1, fontSize: 14, color: '#444' },
  dBarW: { width: 120, height: 8, background: '#f0f0f0', borderRadius: 4, overflow: 'hidden', flexShrink: 0 },
  dBar: { height: '100%', background: '#1B2A4A', borderRadius: 4 },
  dVal: { fontSize: 14, fontWeight: 700, width: 60, textAlign: 'right', flexShrink: 0 },

  // Users table
  searchBar: { display: 'flex', alignItems: 'center', gap: 12, background: '#fff', borderRadius: 12, padding: '14px 20px', marginBottom: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  searchInp: { flex: 1, border: 'none', outline: 'none', fontSize: 15, background: 'transparent' },
  tbl: { background: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  tblH: { display: 'flex', padding: '14px 24px', background: '#f9fafb', fontSize: 12, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: '1px solid #eee', gap: 12 },
  tblRow: { display: 'flex', alignItems: 'center', padding: '14px 24px', borderBottom: '1px solid #f5f5f5', fontSize: 14, cursor: 'pointer', gap: 12 },
  uDet: { padding: '16px 24px 20px', background: '#f9fafb', borderBottom: '1px solid #eee' },
  uGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px 32px', fontSize: 14, color: '#555' },

  // Tools
  toolGrid: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 20, marginBottom: 28 },
  toolC: { background: '#fff', borderRadius: 12, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  bTrack: { flex: 1, height: 10, background: '#f0f0f0', borderRadius: 5, overflow: 'hidden' },
  bFill: { height: '100%', borderRadius: 5 },
  lStat: { textAlign: 'center', padding: 20, background: '#f8f9fa', borderRadius: 10, fontSize: 14, color: '#555' },
  lVal: { fontSize: 32, fontWeight: 700, color: '#1B4965', marginBottom: 6 },

  // Engagement financial
  finRow: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginTop: 16 },
  finC: { display: 'flex', alignItems: 'center', gap: 14, padding: 24, background: '#f8f9fa', borderRadius: 12 },
  finV: { fontSize: 20, fontWeight: 700 },
  finL: { fontSize: 13, color: '#888' },

  empty: { color: '#999', fontSize: 15, textAlign: 'center', padding: '32px 0' },
}
