import { useState } from "react"
import { api } from "../api"
import { inr, mask } from "../ui"

// Form, then review, then receipt. The idempotency key stays the same on retry.
function Payment({ title, accounts, reload, fund }) {
  const [f, setF] = useState({ from: accounts.find((a) => a.status === "ACTIVE")?._id || "", to: "", amount: "" })
  const [step, setStep] = useState("form")
  const [key, setKey] = useState("")
  const [msg, setMsg] = useState("")
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  function review(e) {
    e.preventDefault(); setMsg(""); setKey(crypto.randomUUID()); setStep("review")
  }
  async function confirm() {
    setBusy(true); setMsg("")
    const body = { toAccount: f.to.trim(), amount: Number(f.amount), idempotencyKey: key }
    try {
      const res = await (fund ? api.fund(body) : api.transfer({ ...body, fromAccount: f.from }))
      setMsg(res.message); setStep(res.message.includes("still processing") ? "pending" : "done"); reload()
    } catch (e) { setMsg(e.message) }
    setBusy(false)
  }

  if (!fund && !f.from) return <p>You need an active account to send money. <a href="#/open-account">Open account</a></p>
  const summary = <p><b className="big">{inr(f.amount)}</b><br />to <code>{f.to}</code>{!fund && <><br />from {mask(f.from)}</>}</p>
  return (
    <>
      <h1>{title}</h1>
      {step === "form" && (
        <form className="panel form" onSubmit={review}>
          {!fund && <label>From account<select value={f.from} onChange={set("from")}>
            {accounts.filter((a) => a.status === "ACTIVE").map((a) => <option key={a._id} value={a._id}>{mask(a._id)} ({inr(a.balance)})</option>)}
          </select></label>}
          <label>Recipient account ID<input required pattern="\s*[a-fA-F0-9]{24}\s*" title="24-character account ID" value={f.to} onChange={set("to")} /></label>
          <label>Amount (₹)<input required type="number" min="1" step="0.01" value={f.amount} onChange={set("amount")} /></label>
          <button>Review payment</button>
        </form>
      )}
      {step === "review" && (
        <div className="panel form">{summary}
          {msg && <p className="msg bad" role="alert">{msg}</p>}
          <button onClick={confirm} disabled={busy}>{busy ? "Processing…" : "Confirm payment"}</button>
          <button className="ghost" onClick={() => setStep("form")} disabled={busy}>Edit details</button>
        </div>
      )}
      {(step === "done" || step === "pending") && (
        <div className="panel form" role="status">
          <h2 className={step === "done" ? "cr" : ""}>{step === "done" ? "Payment successful" : "Payment processing"}</h2>
          {summary}<p className="muted">{msg}. Reference: {key}</p>
          <a href="#/transactions">View history</a>
        </div>
      )}
    </>
  )
}

export const Send = (p) => <Payment {...p} title="Send money" />
export const AddFunds = (p) => <Payment {...p} title="Add initial funds" fund />
