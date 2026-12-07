const userModel = require("../models/user.model")
const jwt = require("jsonwebtoken")
const emailService = require("../services/email.service")
const tokenBlackListModel = require("../models/blackList.model")

const baseCookie = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" }
const cookieOptions = { ...baseCookie, maxAge: 3 * 24 * 60 * 60 * 1000 }

function publicUser(user) {
    return { _id: user._id, email: user.email, name: user.name, isSystemUser: !!user.systemUser }
}

const isText = (value) => typeof value === "string" && value.trim() !== ""

/**
* - user register controller
* - POST /api/auth/register
*/
async function userRegisterController(req, res) {
    const { email, password, name } = req.body

    if (!isText(email) || !isText(password) || !isText(name)) {
        return res.status(400).json({ message: "Name, email and password are required" })
    }

    const isExists = await userModel.findOne({
        email: email.trim().toLowerCase()
    })

    if (isExists) {
        return res.status(422).json({
            message: "User already exists with email.",
            status: "failed"
        })
    }

    const user = await userModel.create({
        email, password, name: name.trim()
    })

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "3d" })

    res.cookie("token", token, cookieOptions)

    res.status(201).json({
        user: publicUser(user),
        token
    })

    emailService.sendRegistrationEmail(user.email, user.name)
}

/**
 * - User Login Controller
 * - POST /api/auth/login
  */

async function userLoginController(req, res) {
    const { email, password } = req.body

    if (!isText(email) || !isText(password)) {
        return res.status(400).json({ message: "Email and password are required" })
    }

    const user = await userModel.findOne({ email: email.trim().toLowerCase() }).select("+password +systemUser")

    if (!user) {
        return res.status(401).json({
            message: "Email or password is INVALID"
        })
    }

    const isValidPassword = await user.comparePassword(password)

    if (!isValidPassword) {
        return res.status(401).json({
            message: "Email or password is INVALID"
        })
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "3d" })

    res.cookie("token", token, cookieOptions)

    res.status(200).json({
        user: publicUser(user),
        token
    })

}


/**
 * - User Logout Controller
 * - POST /api/auth/logout
  */
async function userLogoutController(req, res) {
    const token = req.cookies?.token || req.headers.authorization?.split(" ")[ 1 ]

    if (token) {
        try {
            await tokenBlackListModel.create({ token })
        } catch (err) {
            // already blacklisted (logged out twice) is fine
            if (err.code !== 11000) throw err
        }
    }

    res.clearCookie("token", baseCookie)

    res.status(200).json({
        message: "User logged out successfully"
    })

}

/**
 * - Current user (used by the frontend to restore a session)
 * - GET /api/auth/me
 */
async function userMeController(req, res) {
    res.status(200).json({ user: publicUser(req.user) })
}


module.exports = {
    userMeController,
    userRegisterController,
    userLoginController,
    userLogoutController
}
