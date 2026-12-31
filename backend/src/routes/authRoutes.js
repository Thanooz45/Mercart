const express = require("express");
const { register, login, logout } = require("../controllers/authController");
const { authLimiter } = require("../middleware/rateLimiters");

const router = express.Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", logout);

module.exports = router;
