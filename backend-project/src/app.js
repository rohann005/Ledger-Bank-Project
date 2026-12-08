const express = require("express")
const cookieParser = require("cookie-parser")

const cors = require("cors")

const app = express()

app.use(cors({
    origin:["http://localhost:5173", "https://frontend-lemon-seven-74.vercel.app"],
    credentials: true,
}))
app.use(express.json())
app.use(cookieParser())

/**
 * - Routes required
 */
const authRouter = require("./routes/auth.routes")
const accountRouter = require("./routes/account.routes")
const transactionRoutes = require("./routes/transaction.routes")

/**
 * - Use Routes
 */

app.get("/", (req, res) => {
    res.send("Ledger Service is up and running")
})

app.use("/api/auth", authRouter)
app.use("/api/accounts", accountRouter)
app.use("/api/transactions", transactionRoutes)

app.use("/api", (req, res) => {
    res.status(404).json({ message: "Route not found" })
})

/**
 * - Error handler: always reply with JSON so the frontend can show the message
 */
app.use((err, req, res, next) => {
    if (err.name === "ValidationError") {
        return res.status(400).json({ message: Object.values(err.errors)[ 0 ].message })
    }
    if (err.name === "CastError") {
        return res.status(400).json({ message: "Invalid ID" })
    }
    if (err.code === 11000) {
        return res.status(422).json({ message: "This value already exists" })
    }
    const status = err.status || err.statusCode
    if (status && status < 500) {
        return res.status(status).json({ message: "Invalid request" })
    }
    console.error(err)
    res.status(500).json({ message: "Something went wrong on the server" })
})

module.exports = app
