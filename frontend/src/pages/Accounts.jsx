import { useState } from "react"
import { api } from "../api"
import { AccountCard, Copy, Entries, go, inr, when } from "../ui"

export const Accounts = ({ accounts }) => (
  <>
    <h1>Accounts</h1>
    <div className="actions"><a href="#/open-account">Open account</a></div>
    <div className="grid">{accounts.map((a) => <AccountCard key={a._id} a={a} />)}</div>
    {!accounts.length && <p className="muted">No accounts yet.</p>}
  </>
)

export function OpenAccount({ reload }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  async function open() {
    setBusy(true); setError("")
    try { const { account } = await api.createAccount(); await reload(); go(`/accounts/${account._id}`) }
    catch (e) { setError(e.message); setBusy(false) }
  }
  return (
    <>
      <h1>Open account</h1>
      <div className="panel form">
        <p>A new INR account is created instantly with a balance of ₹0.00.</p>
        {error && <p className="msg bad" role="alert">{error}</p>}
        <button onClick={open} disabled={busy}>{busy ? "Opening…" : "Open account"}</button>
      </div>
    </>
  )
}

export function AccountDetail({ accounts, id }) {
  const a = accounts.find((x) => x._id === id)
  if (!a) return <p>Account not found. <a href="#/accounts">Back to accounts</a></p>
  return (
    <>
      <h1>{inr(a.balance)}</h1>
      <div className="panel">
        <p>Account ID <code>{a._id}</code> <Copy text={a._id} /></p>
        <p className="muted">{a.status.toLowerCase()}, {a.currency}, opened {when(a.createdAt)}</p>
      </div>
      <h2>Statement</h2>
      <Entries list={a.entries} />
    </>
  )
}
