require('dotenv').config()

const missing = ['MONGO_URI', 'JWT_SECRET'].filter((key) => !process.env[key])
if (missing.length) {
    console.error(`Missing ${missing.join(', ')} in Backend Project/.env`)
    process.exit(1)
}

const app = require('./src/app')
const connectDB = require('./src/config/db')

const PORT = process.env.PORT || 3000

// start listening only once the database is connected
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`)
    })
})
