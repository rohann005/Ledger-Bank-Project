import { useState } from "react"
import { Entries, when } from "../ui"

export default function Transactions({ accounts, entries }) {
  const [account, setAccount] = useState("")
  const [type, setType] = useState("")
  const list = entries.filter((e) => (!account || e.account === account) && (!type || e.type === type))

  function download() {
    const rows = [["Date", "Account", "Type", "Amount", "Balance"],
      ...list.map((e) => [when(e.transaction?.createdAt), e.account, e.type, e.amount, e.balanceAfter])]
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n")], { type: "text/csv" }))
    Object.assign(document.createElement("a"), { href: url, download: "statement.csv" }).click()
    URL.revokeObjectURL(url)
  }
  return (
    <>
      <h1>Transaction history</h1>
      <div className="filters">
        <select aria-label="Account" value={account} onChange={(e) => setAccount(e.target.value)}>
          <option value="">All accounts</option>
          {accounts.map((a) => <option key={a._id} value={a._id}>•••• {a._id.slice(-6)}</option>)}
        </select>
        <select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Money in and out</option><option value="CREDIT">Money in</option><option value="DEBIT">Money out</option>
        </select>
        <button onClick={download} disabled={!list.length}>Download CSV</button>
      </div>
      <Entries list={list} />
    </>
  )
}
