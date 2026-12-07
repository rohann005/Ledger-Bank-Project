<<<<<<< HEAD
# Banking app

Express + MongoDB ledger (`Backend Project`) with a React + Vite frontend (`frontend`).

## Run it

1. Check `Backend Project/.env` has `MONGO_URI` (MongoDB Atlas, transactions need it) and `JWT_SECRET`.
   Gmail values (`EMAIL_USER`, `CLIENT_ID`, `CLIENT_SECRET`, `REFRESH_TOKEN`) are optional; without them emails are skipped.
2. From this folder:

       npm run setup     # installs root, backend and frontend packages (first time only)
       npm run dev       # backend on :3000, frontend on http://localhost:5173

Or run them separately: `npm run dev` inside `Backend Project`, then inside `frontend`.

## Getting money into accounts

New users start with ₹0. One user has to be the system user:

1. Register a user in the app and create an account for them.
2. In MongoDB Atlas (Browse Collections > users), set `systemUser` to `true` on that user.
3. Log in as them. An "Add initial funds" panel appears; it moves money from their first account into any account ID you paste in.
=======
# Ledger-Bank-Project
>>>>>>> d8231b410e629a798f86f9c35dcad82786fc76a1
