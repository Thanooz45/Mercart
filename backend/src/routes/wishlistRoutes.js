const express = require("express");
const router = express.Router();

const {
  addToWishlist,
  getWishlist,
  removeWishlist,
  createWishlistShare,
  revokeWishlistShare,
  getSharedWishlist,
} = require("../controllers/wishlistController");

const authMiddleware = require("../middleware/authMiddleware");

router.get("/shared/:token", getSharedWishlist);
router.post("/share", authMiddleware, createWishlistShare);
router.delete("/share/:token", authMiddleware, revokeWishlistShare);

router.post("/", authMiddleware, addToWishlist);

router.get("/", authMiddleware, getWishlist);

router.delete("/:productId", authMiddleware, removeWishlist);

module.exports = router;
