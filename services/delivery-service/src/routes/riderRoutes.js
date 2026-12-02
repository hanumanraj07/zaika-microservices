const express = require("express");
const { getRiders, getRiderById } = require("../controllers/riderController");

const router = express.Router();

router.get("/", getRiders);
router.get("/:id", getRiderById);

module.exports = router;
