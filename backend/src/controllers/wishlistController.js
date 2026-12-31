const db = require("../config/db");

exports.addToWishlist = async (req, res) => {
  try {
    if (!req.body.productId) return res.status(400).json({ message: "Product ID is required" });
    await db.query("INSERT INTO wishlist (user_id, product_id) VALUES ($1, $2)", [req.user.id, req.body.productId]);
    res.status(201).json({ message: "Added to wishlist" });
  } catch (error) {
    if (error.code === "23505") return res.status(400).json({ message: "Product already in wishlist" });
    console.error(error); res.status(500).json({ message: "Failed to add to wishlist" });
  }
};

exports.getWishlist = async (req, res) => {
  try {
    const { rows } = await db.query(`SELECT wishlist.id, products.id AS "productId", products.name, products.price, products.image, products.category
      FROM wishlist JOIN products ON wishlist.product_id = products.id WHERE wishlist.user_id = $1`, [req.user.id]);
    res.json(rows);
  } catch (error) {
    console.error(error); res.status(500).json({ message: "Failed to fetch wishlist" });
  }
};

exports.removeWishlist = async (req, res) => {
  try {
    const result = await db.query("DELETE FROM wishlist WHERE user_id = $1 AND product_id = $2", [req.user.id, req.params.productId]);
    if (!result.rowCount) return res.status(404).json({ message: "Wishlist item not found" });
    res.json({ message: "Removed from wishlist" });
  } catch (error) {
    console.error(error); res.status(500).json({ message: "Database error" });
  }
};
