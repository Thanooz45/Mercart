const db = require("../config/db");

const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;
    await db.query(`INSERT INTO cart (user_id, product_id, quantity) VALUES ($1, $2, $3)
      ON CONFLICT (user_id, product_id) DO UPDATE SET quantity = cart.quantity + EXCLUDED.quantity`, [req.user.id, productId, quantity]);
    res.status(201).json({ message: "Product added to cart" });
  } catch (error) {
    console.error(error); res.status(500).json({ message: "Failed to add product to cart" });
  }
};

const getCart = async (req, res) => {
  try {
    const { rows } = await db.query(`SELECT cart.id, cart.quantity, products.id AS "productId", products.name, products.price, products.image
      FROM cart JOIN products ON cart.product_id = products.id WHERE cart.user_id = $1`, [req.user.id]);
    res.json(rows);
  } catch (error) {
    console.error(error); res.status(500).json({ message: "Failed to fetch cart" });
  }
};

const updateCart = async (req, res) => {
  try {
    const result = await db.query("UPDATE cart SET quantity = $1 WHERE id = $2 AND user_id = $3", [req.body.quantity, req.params.id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ message: "Cart item not found" });
    res.json({ message: "Cart updated successfully" });
  } catch (error) {
    console.error(error); res.status(500).json({ message: "Failed to update cart" });
  }
};

const removeFromCart = async (req, res) => {
  try {
    const result = await db.query("DELETE FROM cart WHERE id = $1 AND user_id = $2", [req.params.id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ message: "Cart item not found" });
    res.json({ message: "Item removed from cart" });
  } catch (error) {
    console.error(error); res.status(500).json({ message: "Failed to remove item" });
  }
};

module.exports = { addToCart, getCart, updateCart, removeFromCart };
