const db = require("../config/db");
const { isPositiveIntegerId } = require("../validation");

const allowedStatuses = new Set([
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
]);

const listOrders = async (_req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT orders.id, orders.user_id AS "userId", users.name AS "customerName",
       orders.total, orders.payment_method AS "paymentMethod", orders.status, orders.created_at AS "createdAt"
       FROM orders JOIN users ON users.id = orders.user_id
       ORDER BY orders.created_at DESC, orders.id DESC`,
    );
    return res.json(rows);
  } catch (error) {
    console.error("Admin order list failed:", error.message);
    return res.status(500).json({ message: "Could not load orders." });
  }
};

const updateOrderStatus = async (req, res) => {
  if (!isPositiveIntegerId(req.params.id)) {
    return res
      .status(400)
      .json({ message: "Order ID must be a positive integer." });
  }
  const status = req.body?.status;
  if (!allowedStatuses.has(status)) {
    return res.status(400).json({ message: "Choose a valid order status." });
  }

  let client;
  try {
    client = await db.connect();
    await client.query("BEGIN");
    const { rows } = await client.query(
      "SELECT id, status FROM orders WHERE id = $1 FOR UPDATE",
      [req.params.id],
    );
    if (!rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Order not found." });
    }
    if (rows[0].status === status) {
      await client.query("COMMIT");
      return res.json({ message: "Order status is already up to date." });
    }
    const {
      rows: [updated],
    } = await client.query(
      "UPDATE orders SET status = $1 WHERE id = $2 RETURNING id, status",
      [status, req.params.id],
    );
    await client.query(
      "INSERT INTO order_status_history (order_id, status, changed_by) VALUES ($1, $2, $3)",
      [updated.id, updated.status, req.user.id],
    );
    await client.query("COMMIT");
    return res.json({ message: "Order status updated.", order: updated });
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => {});
    console.error("Admin status update failed:", error.message);
    return res
      .status(500)
      .json({ message: "Could not update the order status." });
  } finally {
    client?.release();
  }
};

module.exports = { listOrders, updateOrderStatus, allowedStatuses };
