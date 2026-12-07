const mongoose = require("mongoose")

function connectToDB() {

    return mongoose.connect(process.env.MONGO_URI)
        .then(() => {
            console.log("server is connected to DB")
        })
        .catch(err => {
            console.error("Error connecting to DB:", err.message)
            process.exit(1)
        })

}


module.exports = connectToDB
