# Backend Ledger — frontend

React + Vite. Run the backend first (`npm run dev` in "Backend Project", port 3000), then:

    cd frontend
    npm install
    npm run dev        # http://localhost:5173

Vite proxies `/api` to `http://localhost:3000`, so no CORS setup is needed in development.

To fund accounts, one user must be a system user: in MongoDB set `systemUser: true` on that
user's document, log in as them, and create an account. An "Add funds" page then appears.
