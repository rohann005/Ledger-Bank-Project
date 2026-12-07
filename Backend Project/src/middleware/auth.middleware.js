const userModel = require("../models/user.model")
const jwt = require("jsonwebtoken")
const tokenBlackListModel = require("../models/blackList.model")


function getToken(req) {
    return req.cookies?.token || req.headers.authorization?.split(" ")[ 1 ]
}

async function authenticate(req, res, next, { systemOnly }) {

    const token = getToken(req)

    if (!token) {
        return res.status(401).json({
            message: "Unauthorized access, token is missing"
        })
    }

    const isBlacklisted = await tokenBlackListModel.findOne({ token })

    if (isBlacklisted) {
        return res.status(401).json({
            message: "Unauthorized access, token is invalid"
        })
    }

    let user
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        user = await userModel.findById(decoded.userId).select("+systemUser")
    } catch (err) {
        return res.status(401).json({
            message: "Unauthorized access, token is invalid"
        })
    }

    if (!user) {
        return res.status(401).json({
            message: "Unauthorized access, user no longer exists"
        })
    }

    if (systemOnly && !user.systemUser) {
        return res.status(403).json({
            message: "Forbidden access, not a system user"
        })
    }

    req.user = user
    return next()
}

function authMiddleware(req, res, next) {
    return authenticate(req, res, next, { systemOnly: false })
}

function authSystemUserMiddleware(req, res, next) {
    return authenticate(req, res, next, { systemOnly: true })
}

module.exports = {
    authMiddleware,
    authSystemUserMiddleware
}
