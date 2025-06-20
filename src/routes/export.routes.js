const router = require("express").Router()
const { exportFile } = require("../controllers/export.controller")

router.put("/", exportFile)

module.exports = router;