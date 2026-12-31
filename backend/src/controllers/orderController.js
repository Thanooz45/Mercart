const db = require("../config/db");
const { isPositiveIntegerId } = require("../validation");

const placeOrder = async (req, res) => {
  const client = await db.connect();
  try {
    const userId = req.user.id;
    const paymentMethod = req.body.paymentMethod || "Cash on Delivery";
    const shipping = req.body.shippingAddress || {};
    const requiredAddress = [
      shipping.fullName,
      shipping.phone,
      shipping.address,
      shipping.city,
      shipping.state,
      shipping.postalCode,
    ];
    if (requiredAddress.some((value) => !String(value || "").trim())) {
      return res.status(400).json({
        message: "Complete the shipping address before placing your order",
      });
    }
    if (paymentMethod !== "Cash on Delivery") {
      return res
        .status(400)
        .json({ message: "Cash on Delivery is the available payment method" });
    }
    await client.query("BEGIN");
    const { rows: cartItems } = await client.query(
      `SELECT cart.product_id, cart.quantity, products.price
      FROM cart JOIN products ON cart.product_id = products.id WHERE cart.user_id = $1 FOR UPDATE`,
      [userId],
    );
    if (!cartItems.length) {
      await client.query("ROLLBACK");
      return res.status(400).json({ message: "Cart is empty" });
    }
    const totalAmount = cartItems.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0,
    );
    const {
      rows: [order],
    } = await client.query(
      `INSERT INTO orders
      (user_id, total, payment_method, shipping_name, shipping_phone, shipping_address, shipping_city, shipping_state, shipping_postal_code)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [
        userId,
        totalAmount,
        paymentMethod,
        shipping.fullName.trim(),
        shipping.phone.trim(),
        shipping.address.trim(),
        shipping.city.trim(),
        shipping.state.trim(),
        shipping.postalCode.trim(),
      ],
    );
    await client.query(
      "INSERT INTO order_status_history (order_id, status, changed_by) VALUES ($1, 'Pending', $2)",
      [order.id, userId],
    );
    for (const item of cartItems) {
      await client.query(
        "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)",
        [order.id, item.product_id, item.quantity, item.price],
      );
    }
    await client.query("DELETE FROM cart WHERE user_id = $1", [userId]);
    await client.query("COMMIT");
    res.status(201).json({
      message: "Order placed successfully",
      orderId: order.id,
      total: totalAmount,
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(error);
    res.status(500).json({ message: "Failed to place order" });
  } finally {
    client.release();
  }
};

const getMyOrders = async (req, res) => {
  try {
    const { rows } = await db.query(
      "SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC",
      [req.user.id],
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
};

const getOrderDetails = async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT orders.id AS "orderId", orders.total, orders.payment_method, orders.status, orders.created_at,
      orders.shipping_name, orders.shipping_phone, orders.shipping_address, orders.shipping_city, orders.shipping_state, orders.shipping_postal_code,
      products.id AS "productId", products.name, products.image, order_items.quantity, order_items.price
      FROM orders JOIN order_items ON orders.id = order_items.order_id JOIN products ON order_items.product_id = products.id
      WHERE orders.id = $1 AND orders.user_id = $2`,
      [req.params.id, req.user.id],
    );
    if (!rows.length)
      return res.status(404).json({ message: "Order not found" });
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch order details" });
  }
};

const getOrderTimeline = async (req, res) => {
  if (!isPositiveIntegerId(req.params.id)) {
    return res
      .status(400)
      .json({ message: "Order ID must be a positive integer." });
  }
  try {
    const order = await db.query(
      "SELECT id FROM orders WHERE id = $1 AND user_id = $2",
      [req.params.id, req.user.id],
    );
    if (!order.rowCount)
      return res.status(404).json({ message: "Order not found." });
    const { rows } = await db.query(
      `SELECT status, created_at AS "createdAt" FROM order_status_history WHERE order_id = $1 ORDER BY created_at, id`,
      [req.params.id],
    );
    return res.json(rows);
  } catch (error) {
    console.error("Order timeline lookup failed:", error.message);
    return res.status(500).json({ message: "Could not load order history." });
  }
};

const cancelPendingOrder = async (req, res) => {
  if (!isPositiveIntegerId(req.params.id)) {
    return res
      .status(400)
      .json({ message: "Order ID must be a positive integer." });
  }
  let client;
  try {
    client = await db.connect();
    await client.query("BEGIN");
    const { rows } = await client.query(
      "SELECT id, status FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE",
      [req.params.id, req.user.id],
    );
    if (!rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Order not found." });
    }
    if (rows[0].status !== "Pending") {
      await client.query("ROLLBACK");
      return res
        .status(409)
        .json({ message: "Only Pending orders can be cancelled." });
    }
    await client.query("UPDATE orders SET status = 'Cancelled' WHERE id = $1", [
      req.params.id,
    ]);
    await client.query(
      "INSERT INTO order_status_history (order_id, status, changed_by) VALUES ($1, 'Cancelled', $2)",
      [req.params.id, req.user.id],
    );
    await client.query("COMMIT");
    return res.json({ message: "Order cancelled." });
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => {});
    console.error("Order cancellation failed:", error.message);
    return res.status(500).json({ message: "Could not cancel this order." });
  } finally {
    client?.release();
  }
};

module.exports = {
  placeOrder,
  getMyOrders,
  getOrderDetails,
  getOrderTimeline,
  cancelPendingOrder,
};
