import { useState } from "react"
import { api } from "../api"

export default function Auth({ register, onAuth }) {
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    setBusy(true); setError("")
    try { onAuth((await (register ? api.register(f) : api.login(f))).user) }
    catch (err) { setError(err.message); setBusy(false) }
  }
  return (
    <div className="auth">
      <aside><b className="brand">Ledger Bank</b><h2>Your money, accounted for to the last rupee.</h2></aside>
      <form onSubmit={submit} key={String(register)}>
        <h1>{register ? "Register" : "Log in"}</h1>
        {register && <label>Full name<input name="name" required autoComplete="name" /></label>}
        <label>Email<input name="email" type="email" required autoComplete="email" /></label>
        <label>Password<input name="password" type="password" required minLength={6} autoComplete={register ? "new-password" : "current-password"} /></label>
        {error && <p className="msg bad" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? "Please wait…" : register ? "Register" : "Log in"}</button>
        <a href={register ? "#/login" : "#/register"}>{register ? "Already registered? Log in" : "New customer? Register"}</a>
      </form>
    </div>
  )
}
