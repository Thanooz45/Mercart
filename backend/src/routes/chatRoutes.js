const express = require("express");
const {
  chat,
  buildBudgetBag,
  quoteBudgetBag,
} = require("../controllers/chatController");
const { chatLimiter } = require("../middleware/rateLimiters");

const router = express.Router();
router.post("/", chatLimiter, chat);
router.post("/budget", chatLimiter, buildBudgetBag);
router.post("/budget/quote", chatLimiter, quoteBudgetBag);

module.exports = router;
