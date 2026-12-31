const db = require("../config/db");

const adminMiddleware = async (req, res, next) => {
  try {
    const { rows } = await db.query("SELECT role FROM users WHERE id = $1", [
      req.user.id,
    ]);
    if (rows[0]?.role !== "admin") {
      return res.status(403).json({ message: "Admin access is required." });
    }
    req.user.role = "admin";
    return next();
  } catch (error) {
    console.error("Admin authorization failed:", error.message);
    return res.status(500).json({ message: "Could not verify admin access." });
  }
};

module.exports = adminMiddleware;
