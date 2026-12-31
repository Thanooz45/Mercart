const express = require("express");
const router = express.Router();
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");
const authMiddleware = require("../middleware/authMiddleware");
const {
  getProductReviews,
  createReview,
} = require("../controllers/reviewController");

const {
  getAllProducts,
  getProductById,
} = require("../controllers/productController");

router.get("/:productId/reviews", optionalAuthMiddleware, getProductReviews);
router.post("/:productId/reviews", authMiddleware, createReview);

// GET all products
router.get("/", getAllProducts);
router.get("/:id", getProductById);
module.exports = router;
