module.exports = {
    commonResponseHandler: async (res, status, message, data) => {
        res.status(status).json({ message, data })
    },
}