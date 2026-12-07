import { useState } from "react"
import { AccountCard, Entries, inr } from "../ui"

export default function Home({ user, accounts, entries }) {
  const [hide, setHide] = useState(false)
  const total = accounts.reduce((s, a) => s + a.balance, 0)
  return (
    <>
      <p className="muted">Welcome, {user.name}</p>
      <h1 className="total">{hide ? "₹ ••••••" : inr(total)}</h1>
      <p className="muted">Total balance <button className="ghost" onClick={() => setHide(!hide)}>{hide ? "Show" : "Hide"}</button></p>
      <div className="actions">
        <a href="#/send">Send money</a><a href="#/open-account">Open account</a><a href="#/transactions">View history</a>
      </div>
      <h2>Your accounts</h2>
      <div className="grid">{accounts.map((a) => <AccountCard key={a._id} a={a} hide={hide} />)}</div>
      {!accounts.length && <p className="panel">You have no account yet. <a href="#/open-account">Open your first account</a></p>}
      <h2>Recent transactions</h2>
      <Entries list={entries.slice(0, 5)} />
    </>
  )
}
