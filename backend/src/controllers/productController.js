const db = require("../config/db");

const getAllProducts = async (req, res) => {
  try {
    const { rows } = await db.query("SELECT * FROM products ORDER BY id");
    res.status(200).json(rows);
  } catch (error) {
    res.status(500).json({ message: "Error fetching products", error: error.message });
  }
};

const getProductById = async (req, res) => {
  try {
    const { rows } = await db.query("SELECT * FROM products WHERE id = $1", [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Product not found" });
    res.status(200).json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: "Error fetching product", error: error.message });
  }
};

module.exports = { getAllProducts, getProductById };
