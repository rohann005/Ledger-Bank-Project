import { useCallback, useEffect, useState } from "react"
import { api } from "./api"
import { go } from "./ui"
import Auth from "./pages/Auth"
import Home from "./pages/Home"
import { Accounts, OpenAccount, AccountDetail } from "./pages/Accounts"
import { Send, AddFunds } from "./pages/Payments"
import Transactions from "./pages/Transactions"
import Profile from "./pages/Profile"

const useRoute = () => {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const on = () => { setHash(location.hash); scrollTo(0, 0) }
    addEventListener("hashchange", on)
    return () => removeEventListener("hashchange", on)
  }, [])
  return hash.replace(/^#\//, "").split("/")
}

export default function App() {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [data, setData] = useState({ accounts: [], entries: [], loading: true, error: "" })
  const [page, id] = useRoute()

  useEffect(() => {
    api.me().then((d) => setUser(d.user)).catch(() => {}).finally(() => setReady(true))
  }, [])

  const reload = useCallback(async () => {
    try {
      const { accounts } = await api.accounts()
      const full = await Promise.all(accounts.map(async (a) => {
        const [b, h] = await Promise.all([api.balance(a._id), api.history(a._id)])
        return { ...a, balance: b.balance, entries: h.entries }
      }))
      const entries = full.flatMap((a) => a.entries)
        .sort((x, y) => new Date(y.transaction?.createdAt) - new Date(x.transaction?.createdAt))
      setData({ accounts: full, entries, loading: false, error: "" })
    } catch (e) { setData((d) => ({ ...d, loading: false, error: e.message })) }
  }, [])

  useEffect(() => { if (user) reload() }, [user, page, reload])

  if (!ready) return <p className="boot">Loading…</p>
  if (!user) return <Auth register={page === "register"} onAuth={(u) => {
    setData({ accounts: [], entries: [], loading: true, error: "" }); setUser(u); go("/")
  }} />

  async function logout() {
    try { await api.logout(); setUser(null); go("/login") }
    catch (e) { setData((d) => ({ ...d, error: e.message })) }
  }
  const props = { ...data, user, id, reload, logout }
  const Page = {
    accounts: id ? AccountDetail : Accounts, "open-account": OpenAccount, send: Send,
    transactions: Transactions, profile: Profile, ...(user.isSystemUser && { "add-funds": AddFunds }),
  }[page] || Home
  const links = [["", "Home"], ["accounts", "Accounts"], ["send", "Send"], ["transactions", "History"], ["profile", "Profile"]]
  if (user.isSystemUser) links.push(["add-funds", "Add funds"])

  return (
    <div className="shell">
      <nav>
        <b className="brand">Ledger Bank</b>
        {links.map(([p, label]) => <a key={p} href={`#/${p}`} className={(page || "") === p ? "on" : ""}>{label}</a>)}
      </nav>
      <main>
        {data.error && <p className="msg bad" role="alert">{data.error}</p>}
        {data.loading ? <p className="muted">Loading your accounts…</p> : <Page key={`${page}/${id}`} {...props} />}
      </main>
    </div>
  )
}
