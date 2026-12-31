const jwt = require("jsonwebtoken");

const optionalAuthMiddleware = (req, _res, next) => {
  const token = req.cookies?.token;
  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      req.user = undefined;
    }
  }
  next();
};

module.exports = optionalAuthMiddleware;
