// Every call goes through /api (proxied to Express). Auth is the httpOnly cookie.
// Same-origin on purpose: Vite proxies /api locally, vercel.json does it in production.
const API_URL = "/api"

async function request(path, { method = "GET", body } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.message || "Request failed")
  return data
}

export const api = {
  me: () => request("/auth/me"),
  login: (body) => request("/auth/login", { method: "POST", body }),
  register: (body) => request("/auth/register", { method: "POST", body }),
  logout: () => request("/auth/logout", { method: "POST" }),
  accounts: () => request("/accounts"),
  createAccount: () => request("/accounts", { method: "POST" }),
  balance: (id) => request(`/accounts/balance/${id}`),
  history: (id) => request(`/transactions/account/${id}`),
  transfer: (body) => request("/transactions", { method: "POST", body }),
  fund: (body) => request("/transactions/system/initial-funds", { method: "POST", body }),
}
