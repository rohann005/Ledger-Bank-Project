const transactionModel = require("../models/transaction.model")
const ledgerModel = require("../models/ledger.model")
const accountModel = require("../models/account.model")
const emailService = require("../services/email.service")
const mongoose = require("mongoose")

const isId = (value) => typeof value === "string" && mongoose.isValidObjectId(value)

/**
 * - Returns a positive amount rounded to 2 decimals, or null if it is not valid
 */
function parseAmount(raw) {
    if (typeof raw !== "number" && typeof raw !== "string") return null
    const value = Number(raw)
    if (!Number.isFinite(value) || value <= 0) return null
    const rounded = Math.round(value * 100) / 100
    return rounded > 0 ? rounded : null
}

/**
 * - Moves money inside one MongoDB transaction:
 *   PENDING transaction -> DEBIT entry -> CREDIT entry -> COMPLETED -> commit
 * - Returns { transaction } or { status, message }
 */
async function executeTransfer({ fromAccount, toAccount, amount, idempotencyKey, checkBalance }) {
    const session = await mongoose.startSession()

    try {
        session.startTransaction()

        if (checkBalance) {
            // Touch the sender's account inside the transaction. Two transfers from the
            // same account at the same moment now conflict, so one is aborted instead of
            // both spending the same money.
            await accountModel.collection.updateOne(
                { _id: fromAccount._id },
                { $inc: { lockVersion: 1 } },
                { session }
            )

            // 4. Derive sender balance from ledger
            const balance = await fromAccount.getBalance(session)

            if (balance < amount) {
                await session.abortTransaction()
                return {
                    status: 400,
                    message: `Insufficient balance. Current balance is ${balance}. Requested amount is ${amount}`
                }
            }
        }

        // 5. Create transaction (PENDING)
        const transaction = (await transactionModel.create([ {
            fromAccount: fromAccount._id,
            toAccount,
            amount,
            idempotencyKey,
            status: "PENDING"
        } ], { session }))[ 0 ]

        // 6. Create DEBIT ledger entry
        await ledgerModel.create([ {
            account: fromAccount._id,
            amount,
            transaction: transaction._id,
            type: "DEBIT"
        } ], { session })

        // 7. Create CREDIT ledger entry
        await ledgerModel.create([ {
            account: toAccount,
            amount,
            transaction: transaction._id,
            type: "CREDIT"
        } ], { session })

        // 8. Mark transaction COMPLETED
        await transactionModel.findOneAndUpdate(
            { _id: transaction._id },
            { status: "COMPLETED" },
            { session }
        )

        // 9. Commit MongoDB session
        await session.commitTransaction()

        transaction.status = "COMPLETED"
        return { transaction }

    } catch (error) {
        await session.abortTransaction().catch(() => { })

        if (error.code === 11000) {
            return { status: 409, message: "A transaction with this idempotencyKey already exists" }
        }

        console.error("Transfer failed:", error.message)
        return { status: 400, message: "Transaction could not be completed, please retry after sometime" }

    } finally {
        session.endSession()
    }
}

/**
 * - Create a new transaction
 * THE 10-STEP TRANSFER FLOW:
     * 1. Validate request
     * 2. Validate idempotency key
     * 3. Check account status
     * 4. Derive sender balance from ledger
     * 5. Create transaction (PENDING)
     * 6. Create DEBIT ledger entry
     * 7. Create CREDIT ledger entry
     * 8. Mark transaction COMPLETED
     * 9. Commit MongoDB session
     * 10. Send email notification
 */

async function createTransaction(req, res) {

    /**
     * 1. Validate request
     */
    const { fromAccount, toAccount, amount: rawAmount, idempotencyKey } = req.body

    if (!fromAccount || !toAccount || !rawAmount || !idempotencyKey) {
        return res.status(400).json({
            message: "FromAccount, toAccount, amount and idempotencyKey are required"
        })
    }

    if (!isId(fromAccount) || !isId(toAccount) || typeof idempotencyKey !== "string") {
        return res.status(400).json({
            message: "fromAccount and toAccount must be valid account IDs"
        })
    }

    const amount = parseAmount(rawAmount)

    if (amount === null) {
        return res.status(400).json({
            message: "Amount must be a positive number"
        })
    }

    if (fromAccount.toLowerCase() === toAccount.toLowerCase()) {
        return res.status(400).json({
            message: "fromAccount and toAccount must be different"
        })
    }

    // only the owner of fromAccount may send money out of it
    const fromUserAccount = await accountModel.findOne({
        _id: fromAccount,
        user: req.user._id
    })

    const toUserAccount = await accountModel.findById(toAccount)

    if (!fromUserAccount || !toUserAccount) {
        return res.status(400).json({
            message: "Invalid fromAccount or toAccount"
        })
    }

    /**
     * 2. Validate idempotency key
     */

    const isTransactionAlreadyExists = await transactionModel.findOne({
        idempotencyKey: idempotencyKey
    })

    if (isTransactionAlreadyExists) {
        // a key that belongs to someone else's transfer is not ours to look at
        if (String(isTransactionAlreadyExists.fromAccount) !== fromAccount.toLowerCase()) {
            return res.status(409).json({
                message: "This idempotencyKey is already used, generate a new one"
            })
        }

        if (isTransactionAlreadyExists.status === "COMPLETED") {
            return res.status(200).json({
                message: "Transaction already processed",
                transaction: isTransactionAlreadyExists
            })

        }

        if (isTransactionAlreadyExists.status === "PENDING") {
            return res.status(200).json({
                message: "Transaction is still processing",
            })
        }

        if (isTransactionAlreadyExists.status === "FAILED") {
            return res.status(500).json({
                message: "Transaction processing failed, please retry"
            })
        }

        if (isTransactionAlreadyExists.status === "REVERSED") {
            return res.status(500).json({
                message: "Transaction was reversed, please retry"
            })
        }
    }

    /**
     * 3. Check account status
     */

    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
        return res.status(400).json({
            message: "Both fromAccount and toAccount must be ACTIVE to process transaction"
        })
    }

    /**
     * 4 - 9. Balance check and money movement (one MongoDB transaction)
     */
    const result = await executeTransfer({
        fromAccount: fromUserAccount,
        toAccount,
        amount,
        idempotencyKey,
        checkBalance: true
    })

    if (!result.transaction) {
        return res.status(result.status).json({ message: result.message })
    }

    /**
     * 10. Send email notification (not awaited, so a slow mail server can't delay the response)
     */
    emailService.sendTransactionEmail(req.user.email, req.user.name, amount, toAccount)

    return res.status(201).json({
        message: "Transaction completed successfully",
        transaction: result.transaction
    })

}

async function createInitialFundsTransaction(req, res) {
    const { toAccount, amount: rawAmount, idempotencyKey } = req.body

    if (!toAccount || !rawAmount || !idempotencyKey) {
        return res.status(400).json({
            message: "toAccount, amount and idempotencyKey are required"
        })
    }

    if (!isId(toAccount) || typeof idempotencyKey !== "string") {
        return res.status(400).json({
            message: "toAccount must be a valid account ID"
        })
    }

    const amount = parseAmount(rawAmount)

    if (amount === null) {
        return res.status(400).json({
            message: "Amount must be a positive number"
        })
    }

    const toUserAccount = await accountModel.findById(toAccount)

    if (!toUserAccount || toUserAccount.status !== "ACTIVE") {
        return res.status(400).json({
            message: "Invalid toAccount"
        })
    }

    const fromUserAccount = await accountModel.findOne({
        user: req.user._id
    })

    if (!fromUserAccount) {
        return res.status(400).json({
            message: "System user account not found"
        })
    }

    if (String(fromUserAccount._id) === toAccount.toLowerCase()) {
        return res.status(400).json({
            message: "Cannot add initial funds to the system account itself"
        })
    }

    const existing = await transactionModel.findOne({ idempotencyKey })

    if (existing) {
        return res.status(200).json({
            message: "Transaction already processed",
            transaction: existing
        })
    }

    // the system account is the source of money, so it is allowed to go negative
    const result = await executeTransfer({
        fromAccount: fromUserAccount,
        toAccount,
        amount,
        idempotencyKey,
        checkBalance: false
    })

    if (!result.transaction) {
        return res.status(result.status).json({ message: result.message })
    }

    return res.status(201).json({
        message: "Initial funds transaction completed successfully",
        transaction: result.transaction
    })

}

/**
 * - GET /api/transactions/account/:accountId
 * - Ledger entries (newest first) with the balance after each entry
 */
async function getAccountTransactions(req, res) {
    const { accountId } = req.params

    if (!isId(accountId)) {
        return res.status(400).json({
            message: "Invalid account ID"
        })
    }

    const account = await accountModel.findOne({
        _id: accountId,
        user: req.user._id
    })

    if (!account) {
        return res.status(404).json({
            message: "Account not found"
        })
    }

    const entries = await ledgerModel.find({ account: account._id })
        .sort({ _id: 1 })
        .populate("transaction", "fromAccount toAccount status createdAt")
        .lean()

    let running = 0
    const history = entries.map((entry) => {
        running = Math.round((running + (entry.type === "CREDIT" ? entry.amount : -entry.amount)) * 100) / 100
        return { ...entry, balanceAfter: running }
    }).reverse()

    res.status(200).json({ entries: history.slice(0, 100) })
}

module.exports = {
    getAccountTransactions,
    createTransaction,
    createInitialFundsTransaction
}
