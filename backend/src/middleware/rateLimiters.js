const { rateLimit } = require("express-rate-limit");

const response = {
  success: false,
  message: "Too many attempts. Please wait a while and try again.",
};

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: response,
});

const chatLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: response,
});

module.exports = { authLimiter, chatLimiter };
