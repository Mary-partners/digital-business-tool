import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, ChevronRight, RotateCcw } from 'lucide-react'
import { trackChatMessage } from './analytics'

const QUICK_QUESTIONS = [
  'How do I track my money?',
  'How do I add a customer?',
  'What is a break-even point?',
  'How do I get a loan?',
  'What is M-PESA Till?',
  'What is a chama?',
  'How do I separate business and personal money?',
  'Which product makes me the most money?',
  'How do I increase my credit score?',
]

const KNOWLEDGE = [
  {
    triggers: ['track money', 'record money', 'track my money', 'record sales', 'bizcash', 'how do i use bizcash'],
    answer: `To track your money using Finances:

1. Tap the **Finances** tab at the bottom of the screen
2. When you make a sale, tap **"Money In"** — enter the amount and what you sold
3. When you spend on your business, tap **"Money Out"** — enter the amount and what it was for (stock, transport, rent, etc.)
4. Your **profit** shows at the top automatically

**Tip:** Record every transaction as it happens. Don't wait until the end of the day — you'll forget some. Even KES 50 matters.

The more you record, the clearer your business picture becomes. After one week, tap "View Product Report" to see which products earn you the most.`
  },
  {
    triggers: ['add customer', 'add a customer', 'sokoconnect', 'customer', 'track customers', 'soko connect'],
    answer: `To add a customer in Marketing:

1. Tap the **Marketing** tab at the bottom
2. Tap **"Add New Customer"**
3. Enter their name, phone number, location, and what they usually buy
4. Choose their type (regular, wholesale, new, restaurant)
5. Tap **"Save Customer"**

**After that:**
- When they buy from you, tap the **bag icon** next to their name to record the sale
- Tap the **WhatsApp icon** to message them directly
- The app will remind you if a customer hasn't bought in 7 days

**Why this matters:** A customer list is proof that you have a real, active business. Lenders value this.`
  },
  {
    triggers: ['break-even', 'breakeven', 'break even'],
    answer: `**Break-even point** = the minimum amount you must sell to cover ALL your costs.

**Example:**
If your monthly costs are:
- Stock/Inputs: KES 15,000
- Transport: KES 2,000
- Rent: KES 3,000
- Airtime: KES 500
- **Total: KES 20,500**

Your break-even is KES 20,500. You need to sell at least this much before you start making profit. Everything above KES 20,500 is your **profit**.

**How to find yours:** Use Finances for one month. Record all money in and money out. The app calculates it for you in the Product Report.

**Why this matters:** If you can tell a lender "My break-even is KES 20,000 and I consistently sell KES 35,000" — that's powerful.`
  },
  {
    triggers: ['get a loan', 'loan', 'credit', 'borrow', 'lending', 'how do i get a loan', 'access finance'],
    answer: `To get a loan, you need to build **proof** that your business can repay. Here's your path:

**Step 1: Build records (1-3 months)**
- Use Finances to record income and expenses daily
- Use Marketing to track customers and repeat sales

**Step 2: Prepare your proof**
- Open LoanReady and complete the checklist
- Get your credit readiness score above 80%

**Step 3: Choose the right lender**
In LoanReady > Financial Services, we list lenders that serve women:
- **KWFT** — Group guarantee loans, no land title needed
- **AFC WAAW** — Government agri-loans for women, lower rates
- **Equity Fanikisha** — Digital banking for women traders
- **Bidhaa Sasa** — Asset finance for farming tools

**Step 4: Approach the lender with:**
- Your M-PESA statement (showing consistent transactions)
- Your Finances records (showing profit)
- Your customer list (showing real buyers)

This is what DigiThrive prepares you for.`
  },
  {
    triggers: ['mpesa till', 'm-pesa till', 'till number', 'buy goods', 'paybill'],
    answer: `**M-PESA Till Number (Buy Goods)** separates your business payments from personal M-PESA.

**Why you need one:**
- Your personal M-PESA mixes airtime for your child, school fees, and business money
- A lender looking at your M-PESA statement can't tell what's business and what's personal
- A Till creates a **separate record** of only business payments

**How to get one:**
1. Go to any Safaricom shop with your ID
2. Ask to register a Till Number (also called Lipa Na M-PESA)
3. It's **free** to set up
4. Customers pay to your Till instead of your personal number

**What happens next:**
- Safaricom tracks every payment to your Till
- This builds your "financial identity"
- Lenders like KWFT and M-Shwari can see this record
- You can get credit offers based on your Till transactions

This is the **single most impactful step** you can take.`
  },
  {
    triggers: ['chama', 'savings group', 'merry go round', 'merry-go-round'],
    answer: `**A chama** is a savings group where members contribute money regularly and take turns receiving the pool.

**How it works:**
- 10 women each put in KES 1,000 per week
- Each week, one person gets KES 10,000
- After 10 weeks, everyone has had a turn

**Why it matters for credit:**
- It proves you can save consistently
- It shows you are part of a trusted group
- Lenders like **KWFT** use chama membership as proof of reliability
- **KCB Chama** offers digital savings groups with loan access

**How to start:**
1. Find 5-10 women you trust (other market traders, business neighbors)
2. Agree on a weekly amount everyone can afford
3. Choose a treasurer or use KCB Chama app to go digital
4. Be consistent — missing payments hurts everyone

**Digital option:** Download the **KCB App** and create a Chama group. This creates a digital savings record that lenders can verify.`
  },
  {
    triggers: ['separate business', 'separate money', 'personal money', 'mix money', 'business money'],
    answer: `**Separating business and personal money** is the foundation of everything else.

**The problem:**
Your M-PESA has school fees, airtime, business stock, personal shopping, and business income all mixed together. You can't tell how much the business actually made.

**3 ways to separate:**

**Option 1: M-PESA Till (Best)**
- Get a free Till Number from Safaricom
- All business payments go to the Till
- Personal stays on your personal M-PESA

**Option 2: Second M-PESA line**
- Get a second SIM card
- Use one for business only, one for personal
- Costs about KES 50 for a new SIM

**Option 3: Finances records (Start here)**
- Even if money goes to the same M-PESA
- Record in Finances what's business income and what's business expense
- This is not perfect, but it's better than nothing

**Start with Option 3 today, move to Option 1 when ready.** Use Finances to record every business transaction. After one month, you'll know exactly what your business earns.`
  },
  {
    triggers: ['which product', 'most money', 'best product', 'what sells', 'product report'],
    answer: `To find which product makes you the most money:

1. Open **Finances** and record sales for at least one week
2. Record what you sold each time (tomatoes, eggs, sukuma, etc.)
3. Tap **"View Product Report"**

**The report shows you:**
- Which products bring in the most income
- Which expense categories cost the most
- Your profit margin (for every KES 100 earned, how much you keep)

**What to do with this information:**
- **Sell more** of what's profitable
- **Reduce or stop** products with high costs and low returns
- **Raise prices** on products where you have loyal customers
- **Negotiate** better buying prices on your biggest expense categories

**Example:** If tomatoes bring in KES 5,000/week but cost KES 3,500, your margin is 30%. If eggs bring in KES 3,000 but cost only KES 1,500, your margin is 50%. Eggs are more profitable per shilling.`
  },
  {
    triggers: ['credit score', 'credit readiness', 'pesaready', 'increase score', 'improve score'],
    answer: `Your **LoanReady score** measures how ready you are to approach a lender.

**How to increase it:**

1. **Set up M-PESA Till** (+10 points)
   Go to Safaricom shop, it's free

2. **Record income/expenses for 1 week** (+10 points)
   Use Finances daily

3. **Record for 1 full month** (+10 points)
   Consistency is key

4. **Know your profit margin** (+10 points)
   Check Finances product report

5. **Add 5+ customers to Marketing** (+10 points)
   Build your buyer list

6. **Get 3+ repeat customers** (+10 points)
   Record their purchases

7. **Take product photos** (+10 points)
   For WhatsApp marketing

8. **Save money regularly** (+10 points)
   Even KES 100/week

9. **Join a chama** (+10 points)
   Group savings build trust

10. **Calculate break-even** (+10 points)
    From your Finances data

**Below 50%** = Getting Started — focus on basic record-keeping
**50-80%** = Building — you're making progress, keep going
**80%+** = Credit Ready — you can approach a lender with confidence`
  },
]

function findAnswer(question) {
  const q = question.toLowerCase().trim()

  // Check knowledge base
  for (const item of KNOWLEDGE) {
    for (const trigger of item.triggers) {
      if (q.includes(trigger) || trigger.includes(q)) {
        return item.answer
      }
    }
  }

  // Fuzzy matching - check for key words
  const words = q.split(/\s+/)
  for (const item of KNOWLEDGE) {
    for (const trigger of item.triggers) {
      const triggerWords = trigger.split(/\s+/)
      const matches = words.filter(w => triggerWords.some(tw => tw.includes(w) || w.includes(tw)))
      if (matches.length >= 2) {
        return item.answer
      }
    }
  }

  return `I don't have a specific answer for that yet, but here's what might help:

- **For money questions** — open Finances and start recording
- **For customer questions** — open Marketing and add buyers
- **For loan/credit questions** — open LoanReady and check the Financial Services tab

You can also try asking one of the suggested questions above.

**Tip:** This assistant knows about Finances, Marketing, LoanReady, M-PESA, loans, savings, and business basics for women in agri.`
}

export default function ChatBot() {
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: `Hello! I'm your DigiThrive assistant. I can help you understand how to use the tools, grow your business, and access finance.\n\nTap a question below, or type your own.`,
    }
  ])
  const [input, setInput] = useState('')
  const listRef = useRef(null)

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages])

  const ask = (question) => {
    trackChatMessage(question)
    const answer = findAnswer(question)
    setMessages(prev => [
      ...prev,
      { role: 'user', text: question },
      { role: 'bot', text: answer },
    ])
    setInput('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!input.trim()) return
    ask(input.trim())
  }

  const resetChat = () => {
    setMessages([{
      role: 'bot',
      text: `Hello! I'm your DigiThrive assistant. How can I help you today?\n\nTap a question below, or type your own.`,
    }])
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100dvh - 140px)' }}>
      <div className="tool-header" style={{ flexShrink: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ color: 'var(--green)', fontSize: 22 }}>
              <Bot size={22} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Ask DigiThrive
            </h1>
            <p>Your business assistant</p>
          </div>
          <button onClick={resetChat} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)' }}>
            <RotateCcw size={18} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div ref={listRef} style={{ flex: 1, overflowY: 'auto', paddingBottom: 8 }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            display: 'flex',
            justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
            marginBottom: 10,
          }}>
            <div style={{
              maxWidth: '88%',
              padding: '10px 14px',
              borderRadius: m.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
              background: m.role === 'user' ? 'var(--green)' : 'var(--gray-100)',
              color: m.role === 'user' ? 'white' : 'var(--gray-900)',
              fontSize: 13,
              lineHeight: 1.7,
              whiteSpace: 'pre-wrap',
            }}>
              {m.text.split('**').map((part, j) =>
                j % 2 === 1
                  ? <strong key={j}>{part}</strong>
                  : <span key={j}>{part}</span>
              )}
            </div>
          </div>
        ))}

        {/* Quick questions - show when few messages */}
        {messages.length <= 2 && (
          <div style={{ padding: '8px 0' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', marginBottom: 8 }}>
              Common questions:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {QUICK_QUESTIONS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => ask(q)}
                  style={{
                    background: 'var(--green-light)',
                    border: '1px solid #C8E6C9',
                    borderRadius: 20,
                    padding: '6px 12px',
                    fontSize: 12,
                    color: 'var(--green)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  {q} <ChevronRight size={12} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} style={{
        display: 'flex', gap: 8, padding: '10px 0', flexShrink: 0,
        borderTop: '1px solid var(--gray-200)',
      }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask a question about your business..."
          style={{
            flex: 1,
            padding: '12px 14px',
            border: '1.5px solid var(--gray-300)',
            borderRadius: 24,
            fontSize: 14,
            outline: 'none',
          }}
        />
        <button type="submit" style={{
          width: 44, height: 44, borderRadius: '50%',
          background: input.trim() ? 'var(--green)' : 'var(--gray-300)',
          border: 'none', color: 'white', display: 'flex',
          alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
          flexShrink: 0,
        }}>
          <Send size={18} />
        </button>
      </form>
    </div>
  )
}
