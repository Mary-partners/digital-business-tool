const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

const queue = []
let flushing = false

function getDeviceInfo() {
  return {
    screen: `${window.screen.width}x${window.screen.height}`,
    ua: navigator.userAgent.slice(0, 120),
    lang: navigator.language,
    online: navigator.onLine,
  }
}

function getUserId() {
  let id = localStorage.getItem('digithrive_uid')
  if (!id) {
    id = 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8)
    localStorage.setItem('digithrive_uid', id)
  }
  return id
}

function getUserMeta() {
  try {
    const raw = localStorage.getItem('digithrive_user')
    if (!raw) return {}
    const u = JSON.parse(raw)
    return {
      user_name: u.name,
      business_name: u.business,
      business_type: u.businessType,
      location: u.location,
    }
  } catch { return {} }
}

export function track(event, data = {}) {
  const entry = {
    event,
    user_id: getUserId(),
    ...getUserMeta(),
    ...data,
    timestamp: new Date().toISOString(),
    ...getDeviceInfo(),
  }

  // Always save locally
  saveLocal(entry)

  // Try to send to Supabase if configured
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    queue.push(entry)
    flushQueue()
  }
}

function saveLocal(entry) {
  try {
    const key = 'digithrive_analytics'
    const existing = JSON.parse(localStorage.getItem(key) || '[]')
    existing.push(entry)
    // Keep last 500 events
    if (existing.length > 500) existing.splice(0, existing.length - 500)
    localStorage.setItem(key, JSON.stringify(existing))
  } catch {}
}

async function flushQueue() {
  if (flushing || queue.length === 0) return
  flushing = true

  const batch = queue.splice(0, queue.length)

  try {
    await fetch(`${SUPABASE_URL}/rest/v1/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Prefer': 'return=minimal',
      },
      body: JSON.stringify(batch),
    })
  } catch {
    // Re-queue failed events
    queue.unshift(...batch)
  }

  flushing = false
}

// Flush on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushQueue()
  })
}

// Migrate old localStorage events to Supabase (runs once)
export function migrateLocalEvents() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return

  const MIGRATED_KEY = 'digithrive_migrated'
  if (localStorage.getItem(MIGRATED_KEY)) return

  try {
    const events = JSON.parse(localStorage.getItem('digithrive_analytics') || '[]')
    if (events.length === 0) { localStorage.setItem(MIGRATED_KEY, '1'); return }

    // Send in batches of 50
    const sendBatch = async (batch) => {
      await fetch(`${SUPABASE_URL}/rest/v1/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Prefer': 'return=minimal',
        },
        body: JSON.stringify(batch),
      })
    }

    const migrate = async () => {
      for (let i = 0; i < events.length; i += 50) {
        try { await sendBatch(events.slice(i, i + 50)) } catch { return }
      }
      localStorage.setItem(MIGRATED_KEY, '1')
    }

    migrate()
  } catch {}
}

// Predefined events
export function trackRegistration(userData) {
  track('registration', {
    business_type: userData.businessType,
    location: userData.location,
  })
}

export function trackToolOpen(toolName) {
  track('tool_open', { tool: toolName })
}

export function trackTransaction(type, amount, category) {
  track('transaction', { type, amount, category })
}

export function trackCustomerAdded() {
  track('customer_added')
}

export function trackSaleRecorded(amount) {
  track('sale_recorded', { amount })
}

export function trackChecklistItem(itemId, completed) {
  track('checklist_item', { item_id: itemId, completed })
}

export function trackFSPViewed(fspName) {
  track('fsp_viewed', { fsp_name: fspName })
}

export function trackChatMessage(question) {
  track('chat_message', { question: question.slice(0, 100) })
}

// Get local analytics data (for admin dashboard)
export function getLocalAnalytics() {
  try {
    return JSON.parse(localStorage.getItem('digithrive_analytics') || '[]')
  } catch { return [] }
}

// Get aggregate stats from all local data
export function getLocalStats() {
  const events = getLocalAnalytics()
  const now = new Date()
  const today = now.toISOString().split('T')[0]
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString()

  return {
    totalEvents: events.length,
    todayEvents: events.filter(e => e.timestamp?.startsWith(today)).length,
    weekEvents: events.filter(e => e.timestamp >= weekAgo).length,
    toolOpens: events.filter(e => e.event === 'tool_open').reduce((acc, e) => {
      acc[e.tool] = (acc[e.tool] || 0) + 1
      return acc
    }, {}),
    transactions: events.filter(e => e.event === 'transaction').length,
    checklistCompletions: events.filter(e => e.event === 'checklist_item' && e.completed).length,
    chatMessages: events.filter(e => e.event === 'chat_message').length,
    customersAdded: events.filter(e => e.event === 'customer_added').length,
  }
}
