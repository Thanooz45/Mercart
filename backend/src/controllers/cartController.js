const db = require("../config/db");
const { isPositiveIntegerId, isValidQuantity } = require("../validation");

const addToCart = async (req, res) => {
  const { productId, quantity = 1 } = req.body || {};
  if (!isPositiveIntegerId(productId)) {
    return res
      .status(400)
      .json({ message: "Product ID must be a positive integer" });
  }
  if (!isValidQuantity(quantity)) {
    return res
      .status(400)
      .json({ message: "Quantity must be a whole number from 1 to 99" });
  }

  try {
    const product = await db.query("SELECT id FROM products WHERE id = $1", [
      productId,
    ]);
    if (!product.rowCount)
      return res.status(404).json({ message: "Product not found" });

    const result = await db.query(
      `INSERT INTO cart (user_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, product_id) DO UPDATE
       SET quantity = cart.quantity + EXCLUDED.quantity
       WHERE cart.quantity + EXCLUDED.quantity <= 99
       RETURNING id`,
      [req.user.id, productId, quantity],
    );
    if (!result.rowCount) {
      return res
        .status(409)
        .json({ message: "A cart item cannot exceed 99 units" });
    }
    return res.status(201).json({ message: "Product added to cart" });
  } catch (error) {
    console.error("Cart add failed:", error.message);
    return res.status(500).json({ message: "Failed to add product to cart" });
  }
};

const addManyToCart = async (req, res) => {
  const items = req.body?.items;
  if (
    !Array.isArray(items) ||
    items.length < 1 ||
    items.length > 40 ||
    items.some(
      (item) =>
        !item ||
        !isPositiveIntegerId(item.productId) ||
        !isValidQuantity(item.quantity) ||
        Object.keys(item).some(
          (key) => !["productId", "quantity"].includes(key),
        ),
    )
  ) {
    return res
      .status(400)
      .json({ message: "Add between 1 and 40 valid products to your bag." });
  }

  let client;
  try {
    client = await db.connect();
    await client.query("BEGIN");
    const ids = items.map((item) => String(item.productId));
    const { rows } = await client.query(
      "SELECT id FROM products WHERE id = ANY($1::bigint[]) FOR SHARE",
      [ids],
    );
    const available = new Set(rows.map((row) => String(row.id)));
    if (ids.some((id) => !available.has(id))) {
      await client.query("ROLLBACK");
      return res
        .status(404)
        .json({ message: "One or more products are no longer available." });
    }

    for (const item of items) {
      const result = await client.query(
        `INSERT INTO cart (user_id, product_id, quantity)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, product_id) DO UPDATE
         SET quantity = cart.quantity + EXCLUDED.quantity
         WHERE cart.quantity + EXCLUDED.quantity <= 99
         RETURNING id`,
        [req.user.id, item.productId, item.quantity],
      );
      if (!result.rowCount) {
        await client.query("ROLLBACK");
        return res
          .status(409)
          .json({
            message:
              "A cart item cannot exceed 99 units. No products were added.",
          });
      }
    }
    await client.query("COMMIT");
    return res.status(201).json({ message: "Your bag was added to the cart." });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {}
    console.error("Bulk cart add failed:", error.message);
    return res
      .status(500)
      .json({ message: "Could not add that bag to your cart." });
  } finally {
    client?.release();
  }
};

const getCart = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT cart.id, cart.quantity, products.id AS "productId", products.name, products.price, products.image
       FROM cart JOIN products ON cart.product_id = products.id
       WHERE cart.user_id = $1 ORDER BY cart.created_at DESC`,
      [req.user.id],
    );
    return res.json(rows);
  } catch (error) {
    console.error("Cart fetch failed:", error.message);
    return res.status(500).json({ message: "Failed to fetch cart" });
  }
};

const updateCart = async (req, res) => {
  const { quantity } = req.body || {};
  if (!isPositiveIntegerId(req.params.id)) {
    return res
      .status(400)
      .json({ message: "Cart item ID must be a positive integer" });
  }
  if (!isValidQuantity(quantity)) {
    return res
      .status(400)
      .json({ message: "Quantity must be a whole number from 1 to 99" });
  }

  try {
    const result = await db.query(
      "UPDATE cart SET quantity = $1 WHERE id = $2 AND user_id = $3",
      [quantity, req.params.id, req.user.id],
    );
    if (!result.rowCount)
      return res.status(404).json({ message: "Cart item not found" });
    return res.json({ message: "Cart updated successfully" });
  } catch (error) {
    console.error("Cart update failed:", error.message);
    return res.status(500).json({ message: "Failed to update cart" });
  }
};

const removeFromCart = async (req, res) => {
  if (!isPositiveIntegerId(req.params.id)) {
    return res
      .status(400)
      .json({ message: "Cart item ID must be a positive integer" });
  }
  try {
    const result = await db.query(
      "DELETE FROM cart WHERE id = $1 AND user_id = $2",
      [req.params.id, req.user.id],
    );
    if (!result.rowCount)
      return res.status(404).json({ message: "Cart item not found" });
    return res.json({ message: "Item removed from cart" });
  } catch (error) {
    console.error("Cart removal failed:", error.message);
    return res.status(500).json({ message: "Failed to remove item" });
  }
};

module.exports = {
  addToCart,
  addManyToCart,
  getCart,
  updateCart,
  removeFromCart,
};
