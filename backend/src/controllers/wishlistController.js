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
