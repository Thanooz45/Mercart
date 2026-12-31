const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const {
  listOrders,
  updateOrderStatus,
} = require("../controllers/adminController");

const router = express.Router();
router.use(authMiddleware, adminMiddleware);
router.get("/orders", listOrders);
router.patch("/orders/:id/status", updateOrderStatus);

module.exports = router;
