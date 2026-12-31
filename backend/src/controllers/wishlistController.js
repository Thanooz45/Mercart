const db = require("../config/db");
const { isPositiveIntegerId } = require("../validation");

exports.addToWishlist = async (req, res) => {
  const { productId } = req.body || {};
  if (!isPositiveIntegerId(productId)) {
    return res
      .status(400)
      .json({ message: "Product ID must be a positive integer" });
  }
  try {
    const product = await db.query("SELECT id FROM products WHERE id = $1", [
      productId,
    ]);
    if (!product.rowCount)
      return res.status(404).json({ message: "Product not found" });
    await db.query(
      "INSERT INTO wishlist (user_id, product_id) VALUES ($1, $2)",
      [req.user.id, productId],
    );
    return res.status(201).json({ message: "Added to wishlist" });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ message: "Product already in wishlist" });
    }
    console.error("Wishlist add failed:", error.message);
    return res.status(500).json({ message: "Failed to add to wishlist" });
  }
};

exports.getWishlist = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT wishlist.id, products.id AS "productId", products.name, products.price,
       products.image, products.category
       FROM wishlist JOIN products ON wishlist.product_id = products.id
       WHERE wishlist.user_id = $1 ORDER BY wishlist.created_at DESC`,
      [req.user.id],
    );
    return res.json(rows);
  } catch (error) {
    console.error("Wishlist fetch failed:", error.message);
    return res.status(500).json({ message: "Failed to fetch wishlist" });
  }
};

exports.removeWishlist = async (req, res) => {
  if (!isPositiveIntegerId(req.params.productId)) {
    return res
      .status(400)
      .json({ message: "Product ID must be a positive integer" });
  }
  try {
    const result = await db.query(
      "DELETE FROM wishlist WHERE user_id = $1 AND product_id = $2",
      [req.user.id, req.params.productId],
    );
    if (!result.rowCount) {
      return res.status(404).json({ message: "Wishlist item not found" });
    }
    return res.json({ message: "Removed from wishlist" });
  } catch (error) {
    console.error("Wishlist removal failed:", error.message);
    return res.status(500).json({ message: "Database error" });
  }
};

const crypto = require("node:crypto");

exports.createWishlistShare = async (req, res) => {
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  try {
    const { rows } = await db.query(
      "INSERT INTO wishlist_shares (user_id, token_hash) VALUES ($1, $2) RETURNING created_at",
      [req.user.id, tokenHash],
    );
    return res.status(201).json({ token, createdAt: rows[0].created_at });
  } catch (error) {
    console.error("Wishlist share creation failed:", error.message);
    return res.status(500).json({ message: "Could not create a share link." });
  }
};

exports.revokeWishlistShare = async (req, res) => {
  const { token } = req.params;
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return res.status(404).json({ message: "Share link not found." });
  }
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  try {
    const result = await db.query(
      `UPDATE wishlist_shares SET revoked_at = CURRENT_TIMESTAMP
       WHERE user_id = $1 AND token_hash = $2 AND revoked_at IS NULL`,
      [req.user.id, tokenHash],
    );
    if (!result.rowCount)
      return res.status(404).json({ message: "Share link not found." });
    return res.json({ message: "Share link revoked." });
  } catch (error) {
    console.error("Wishlist share revocation failed:", error.message);
    return res
      .status(500)
      .json({ message: "Could not revoke that share link." });
  }
};

exports.getSharedWishlist = async (req, res) => {
  const { token } = req.params;
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return res
      .status(404)
      .json({ message: "This wishlist link is unavailable." });
  }
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  try {
    const share = await db.query(
      "SELECT id FROM wishlist_shares WHERE token_hash = $1 AND revoked_at IS NULL",
      [tokenHash],
    );
    if (!share.rowCount)
      return res
        .status(404)
        .json({ message: "This wishlist link is unavailable." });
    const { rows } = await db.query(
      `SELECT products.id AS "productId", products.name, products.price, products.image, products.category
       FROM wishlist_shares shares
       JOIN wishlist ON wishlist.user_id = shares.user_id
       JOIN products ON products.id = wishlist.product_id
       WHERE shares.id = $1
       ORDER BY wishlist.created_at DESC`,
      [share.rows[0].id],
    );
    res.set("Cache-Control", "no-store");
    return res.json({ items: rows });
  } catch (error) {
    console.error("Shared wishlist lookup failed:", error.message);
    return res.status(500).json({ message: "Could not load this wishlist." });
  }
};
