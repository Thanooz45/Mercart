const db = require("../config/db");
const { isPositiveIntegerId } = require("../validation");

const getAllProducts = async (req, res) => {
  try {
    const { rows } = await db.query("SELECT * FROM products ORDER BY id");
    return res.status(200).json(rows);
  } catch (error) {
    console.error("Product list failed:", error.message);
    return res.status(500).json({ message: "Error fetching products" });
  }
};

const getProductById = async (req, res) => {
  if (!isPositiveIntegerId(req.params.id)) {
    return res
      .status(400)
      .json({ message: "Product ID must be a positive integer" });
  }
  try {
    const { rows } = await db.query("SELECT * FROM products WHERE id = $1", [
      req.params.id,
    ]);
    if (!rows.length)
      return res.status(404).json({ message: "Product not found" });
    return res.status(200).json(rows[0]);
  } catch (error) {
    console.error("Product lookup failed:", error.message);
    return res.status(500).json({ message: "Error fetching product" });
  }
};

module.exports = { getAllProducts, getProductById };
