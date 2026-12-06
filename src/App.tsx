import { useEffect } from 'react'
import Accordion from './components/Accordion'
import BlobSection from './components/BlobSection'
import Nav from './components/Nav'
import Tabs, { type TabItem } from './components/Tabs'
import { CFG, mailHref, waHref } from './config'

const decisions: TabItem[] = [
  { id: 'expected', label: 'Expected', panel: <p>Marked as expected. Nothing more to do.</p> },
  { id: 'suspicious', label: 'Suspicious', panel: <p>Marked as suspicious. Check the invoice and ask the supplier.</p> }
]

const steps: TabItem[] = [
  { id: 'add', label: 'Add a statement', panel: <p>Download the Excel or CSV statement from your bank's website and add it to the app. The balance check runs straight away.</p> },
  { id: 'see', label: 'See what looks unusual', panel: <p>The alerts list shows the payments worth a second look, each with the reason and the numbers behind it.</p> },
  { id: 'mark', label: 'Mark each one', panel: <p>Mark each alert as expected or suspicious. Your answer is saved with the alert.</p> },
  { id: 'next', label: 'Keep going', panel: <p>Add the next statement whenever you have it. Payments you already added are recognised and not counted twice.</p> }
]

const plans: TabItem[] = [
  {
    id: 'trial',
    label: 'Trial',
    panel: (
      <>
        <div className="price">Free</div>
        <p>Try it on your own statements.</p>
        <ul className="plan-l">
          <li>Add your own statements</li>
          <li>See the alerts and the reasons</li>
          <li>A limited number of imports and alerts</li>
        </ul>
      </>
    )
  },
  {
    id: 'once',
    label: 'One-time',
    panel: (
      <>
        <div className="price">[YOUR PRICE]</div>
        <p>Pay once and keep it.</p>
        <ul className="plan-l">
          <li>Everything that runs on your computer</li>
          <li>Updates for [YOUR UPDATE PERIOD]</li>
          <li>Your data stays on your PC</li>
        </ul>
      </>
    )
  },
  {
    id: 'sub',
    label: 'Subscription',
    panel: (
      <>
        <div className="price">[YOUR PRICE]</div>
        <p>Everything in One-time, plus features that need our servers.</p>
        <ul className="plan-l">
          <li>Everything in One-time</li>
          <li>Planned: WhatsApp alerts, a phone view, encrypted backup and priority support</li>
        </ul>
      </>
    )
  }
]

const questions = [
  { q: 'Does it need an internet connection?', a: 'Not to read your statements or find unusual payments. That runs on your computer. You need a connection to download statements, to get updates and for any optional online features.' },
  { q: 'Does it see my bank login or move money?', a: 'No. You download the statement yourself and add it to the app. It never asks for your bank password and has no way to make a payment.' },
  { q: 'Why does it not name the payee for some UPI payments?', a: 'Some banks print the payee on the statement and some do not. Where the payee is missing, the app judges the payment against your usual spending and checks for duplicates instead.' },
  { q: 'What if an alert is wrong?', a: 'Mark it as expected. An alert is a prompt to check, not a verdict, and a payment is never called fraud automatically.' }
]

const cards = [
  ['Imports your statements', "Download the Excel or CSV statement from your bank's website and add it to the app. It checks that the running balance adds up, so a missing or misread row is caught instead of ignored."],
  ['Flags unusual payments', 'A payment far above the usual, the same amount paid twice within days, a large first payment to someone new, or a known payee suddenly paid through a different account.'],
  ['Explains each alert', 'Every alert says what looked unusual, shows the numbers behind it and suggests what to check.'],
  ['Stays on your computer', 'The app runs on your own PC and your statements are stored there. It never asks for your bank login and cannot move money.']
]

export default function App() {
  useEffect(() => {
    document.title = `${CFG.brand} - coming soon`
  }, [])

  return (
    <>
      <BlobSection as="header" tone="ink">
        <div className="top">
          <span className="mark">{CFG.brand}</span>
          <Nav />
          <a className="btn" href={mailHref}>Request a demo</a>
        </div>
        <div className="hero">
          <div className="panel">
            <h1>Catch the payment that looks wrong before it costs you.</h1>
            <p className="lede">
              {CFG.brand} reads your bank statement on your own computer and flags payments that look unusual: the same amount paid twice, a payment far larger than usual, a first payment to someone new.
            </p>
            <a className="btn fill" href={waHref}>Request a demo</a>
            <p className="fine">Coming soon for small businesses in Raipur and Chhattisgarh.</p>
          </div>
          <div className="box">
            <div className="ex-h">Example alert, with sample data</div>
            <div className="row"><span>04 Nov</span><span>Supplier X</span><span>₹18,000.00</span></div>
            <div className="row"><span>11 Nov</span><span>Electricity board</span><span>₹3,420.00</span></div>
            <div className="row flag">
              <span>18 Nov</span><span>Supplier X</span><span>₹85,000.00</span>
              <p>This is 4.8 times the usual payment to Supplier X. Check it against the invoice.</p>
            </div>
            <div className="ex-s">
              <Tabs items={decisions} label="Your decision" variant="seg" panelClass="ex-p" sameSize />
            </div>
          </div>
        </div>
      </BlobSection>

      <BlobSection tone="dusk" windows=".card">
        <div className="split">
          <h2>What it does</h2>
          <div className="cards">
            {cards.map(([title, text]) => (
              <div className="card" key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </BlobSection>

      <BlobSection tone="ink" id="how">
        <div className="split panel">
          <h2>How it works</h2>
          <Tabs items={steps} label="Steps" variant="list" />
        </div>
      </BlobSection>

      <BlobSection tone="dusk">
        <div className="split">
          <h2>Banks</h2>
          <div className="copy">
            <p>We are starting with Central Bank of India statements. Other banks are added from real statements, so that each one is read correctly.</p>
            <p>Use a different bank? Send one statement with your name and account number removed, and we will tell you whether we can support it.</p>
          </div>
        </div>
      </BlobSection>

      <BlobSection tone="ink" id="plans">
        <div className="split panel">
          <div>
            <h2>Plans</h2>
            <p style={{ marginTop: 16 }}>Prices are announced at launch.</p>
          </div>
          <div>
            <Tabs items={plans} label="Plan" variant="seg" sameSize />
          </div>
        </div>
      </BlobSection>

      <BlobSection tone="dusk" id="faq">
        <div className="split">
          <h2>Questions</h2>
          <Accordion items={questions} />
        </div>
      </BlobSection>

      <BlobSection tone="ink" id="contact">
        <div className="split panel">
          <h2>See it on your own statement</h2>
          <div className="copy">
            <p>Tell us which bank you use and we will arrange a demo. We will go through one of your statements with you and show you what it flags.</p>
            <div className="btns">
              <a className="btn" href={waHref}>Message us on WhatsApp</a>
              <a className="btn" href={mailHref}>Send an email</a>
            </div>
          </div>
        </div>
      </BlobSection>

      <BlobSection as="footer" tone="dusk">
        <div className="foot">
          <span className="mark">{CFG.brand}</span>
          <span>Coming soon. Raipur, Chhattisgarh.</span>
        </div>
      </BlobSection>
    </>
  )
}
