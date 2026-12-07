import { useState } from "react"
export const inr = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n)
export const mask = (id = "") => `•••• ${id.slice(-6)}`
export const when = (d) => d ? new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—"
export const go = (path) => { location.hash = path }

export function Copy({ text }) {
  const [label, setLabel] = useState("Copy ID")
  const copy = () => navigator.clipboard.writeText(text).then(() => setLabel("Copied"), () => setLabel("Copy failed"))
  return <button type="button" className="ghost" onClick={copy}>{label}</button>
}

export const AccountCard = ({ a, hide }) => (
  <a className="card" href={`#/accounts/${a._id}`}>
    <span>{a.currency} account <em>{a.status.toLowerCase()}</em></span>
    <strong>{hide ? "₹ ••••••" : inr(a.balance)}</strong>
    <span>{mask(a._id)}</span>
  </a>
)

export function Entries({ list }) {
  if (!list.length) return <p className="panel muted">No transactions to show.</p>
  return (
    <ul className="panel list">
      {list.map((e) => {
        const cr = e.type === "CREDIT"
        const other = cr ? e.transaction?.fromAccount : e.transaction?.toAccount
        return (
          <li key={e._id}>
            <div><b>{cr ? "Received from" : "Sent to"} {mask(other)}</b>
              <small>{when(e.transaction?.createdAt)}, account {mask(e.account)}</small></div>
            <div className="num"><b className={cr ? "cr" : "dr"}>{cr ? "+" : "−"}{inr(e.amount)}</b>
              <small>Balance {inr(e.balanceAfter)}</small></div>
          </li>
        )
      })}
    </ul>
  )
}
