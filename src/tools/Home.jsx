import { Wallet, Users, TrendingUp, Lightbulb, ChevronRight } from 'lucide-react'

const TOOLS = [
  {
    num: '1',
    tool: 'Money Tracker',
    navId: 'money',
    color: '#1B2A4A',
    bg: '#E8EDF3',
    icon: Wallet,
    what: 'See exactly how much you make and spend',
    why: 'Most business owners know they are busy — but not how much profit they keep. This tool shows you clearly.',
    does: [
      'Write down every sale (money in) and expense (money out)',
      'See your profit — daily, weekly, or monthly',
      'Track stock — what you bought, what you sold, what is left',
      'See which products make you the most money',
      'Share your money report on WhatsApp',
    ],
    action: 'Write down today\'s first sale or expense.',
  },
  {
    num: '2',
    tool: 'My Customers',
    navId: 'customers',
    color: '#E8913A',
    bg: '#FEF3E7',
    icon: Users,
    what: 'Remember every customer. Sell to them again.',
    why: 'The easiest way to make more money is to sell again to people who already buy from you.',
    does: [
      'Save customer name, phone, and what they buy',
      'Send messages to all customers on WhatsApp — one tap',
      'See who your best repeat buyers are',
      'Get a reminder when someone has not bought in a while',
    ],
    action: 'Add your 3 best customers — the ones who buy often.',
  },
  {
    num: '3',
    tool: 'Credit Score',
    navId: 'credit',
    color: '#1B4965',
    bg: '#E3F2FD',
    icon: TrendingUp,
    what: 'Build proof that your business is real',
    why: 'Banks and lenders want to see records. This tool helps you build that proof step by step.',
    does: [
      'Score your readiness from 0 to 100%',
      'See what a lender would see about your business',
      'Calculate loan payments before you borrow',
      'Find lenders and savings options near you',
    ],
    action: 'Open Credit Score and complete the first 3 steps.',
  },
  {
    num: '4',
    tool: 'Smart Insights',
    navId: 'insights',
    color: '#E8913A',
    bg: '#FEF3E7',
    icon: Lightbulb,
    what: 'Your business advisor — right on your phone',
    why: 'Get simple tips based on your own data. Like having a business advisor who knows your numbers.',
    does: [
      'Alerts: "You spent more than you earned today"',
      'Tips: "Your best-selling product is cooking oil"',
      'Warnings: "Your stock is running low"',
      'Advice: "You can safely borrow up to KES 12,000"',
    ],
    action: 'Use Money Tracker and My Customers first — then check your insights.',
  },
]

export default function Home({ onNavigate, userName }) {
  return (
    <div>
      <div style={{
        background: 'linear-gradient(135deg, #1B2A4A 0%, #0F1B33 100%)',
        borderRadius: 'var(--radius)', padding: '24px 20px', color: 'white', marginBottom: 16,
      }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>
          {userName ? `Welcome, ${userName.split(' ')[0]}` : 'Welcome'}
        </h1>
        <p style={{ fontSize: 14, opacity: 0.9, lineHeight: 1.5 }}>
          4 tools to track money, grow customers, build credit, and get smart advice.
        </p>
      </div>

      <div className="card" style={{ borderLeft: '4px solid var(--navy)' }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>What is this?</h3>
        <p style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.7 }}>
          A free business tool on your phone. It helps you <strong>know your profit</strong>,
          <strong> keep your customers</strong>, and <strong>get ready for loans</strong>.
        </p>
        <p style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.7, marginTop: 8 }}>
          Everything stays on your phone. No internet needed. No account fees.
        </p>
      </div>

      <div className="card" style={{ background: 'var(--gray-50)' }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>How it works</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[
            { n: '1', c: '#1B2A4A', t: 'Track your money', d: 'Write down what comes in and goes out' },
            { n: '2', c: '#E8913A', t: 'Save your customers', d: 'Remember who buys from you and message them' },
            { n: '3', c: '#1B4965', t: 'Build your credit', d: 'Show lenders your business is real' },
            { n: '4', c: '#E8913A', t: 'Get smart tips', d: 'The app tells you what to do next' },
          ].map((s, i) => (
            <div key={i}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: s.c, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16, flexShrink: 0 }}>{s.n}</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{s.t}</div>
                  <div style={{ fontSize: 12, color: 'var(--gray-600)' }}>{s.d}</div>
                </div>
              </div>
              {i < 3 && <div style={{ width: 2, height: 16, background: 'var(--gray-300)', marginLeft: 17 }} />}
            </div>
          ))}
        </div>
      </div>

      <h3 style={{ fontSize: 15, fontWeight: 700, margin: '20px 0 12px' }}>Your 4 tools</h3>

      {TOOLS.map((step) => (
        <div key={step.num} className="card" style={{ borderTop: `4px solid ${step.color}`, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: step.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <step.icon size={20} color={step.color} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: step.color, textTransform: 'uppercase', letterSpacing: 0.5 }}>Tool {step.num}</div>
              <div style={{ fontSize: 17, fontWeight: 700 }}>{step.tool}</div>
            </div>
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: step.color, marginBottom: 4 }}>{step.what}</div>
          <p style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.6, marginBottom: 12 }}>{step.why}</p>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>What you can do</div>
          <ul style={{ fontSize: 13, color: 'var(--gray-700)', paddingLeft: 18, margin: '0 0 12px', lineHeight: 1.8 }}>
            {step.does.map((d, i) => <li key={i}>{d}</li>)}
          </ul>
          <div style={{ background: step.bg, borderRadius: 8, padding: '10px 12px', fontSize: 13, color: step.color, fontWeight: 600, marginBottom: 12 }}>
            First step: {step.action}
          </div>
          <button className="btn" style={{ background: step.color, color: 'white' }} onClick={() => onNavigate(step.navId)}>
            Open {step.tool} <ChevronRight size={16} />
          </button>
        </div>
      ))}

      <div className="card" style={{ textAlign: 'center', marginBottom: 20 }}>
        <div style={{ fontSize: 13, color: 'var(--gray-600)', lineHeight: 1.6 }}>
          <strong>Tip:</strong> Add this app to your home screen. Open browser menu, tap <strong>"Add to Home Screen"</strong>.
        </div>
      </div>
    </div>
  )
}
