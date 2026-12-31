const db = require("../config/db");
const { isPositiveIntegerId } = require("../validation");

const getProductReviews = async (req, res) => {
  if (!isPositiveIntegerId(req.params.productId)) {
    return res
      .status(400)
      .json({ message: "Product ID must be a positive integer." });
  }
  try {
    const { rows } = await db.query(
      `SELECT id, rating, comment, created_at AS "createdAt"
       FROM product_reviews WHERE product_id = $1 ORDER BY created_at DESC, id DESC`,
      [req.params.productId],
    );
    const {
      rows: [summary],
    } = await db.query(
      "SELECT COUNT(*)::int AS count, COALESCE(AVG(rating), 0)::numeric(3,2) AS average FROM product_reviews WHERE product_id = $1",
      [req.params.productId],
    );
    let canReview = false;
    if (req.user?.id) {
      const eligibility = await db.query(
        `SELECT EXISTS (
           SELECT 1 FROM orders
           JOIN order_items ON order_items.order_id = orders.id
           WHERE orders.user_id = $1 AND orders.status = 'Delivered'
             AND order_items.product_id = $2
             AND NOT EXISTS (
               SELECT 1 FROM product_reviews reviews
               WHERE reviews.order_id = orders.id AND reviews.product_id = $2 AND reviews.user_id = $1
             )
         ) AS eligible`,
        [req.user.id, req.params.productId],
      );
      canReview = eligibility.rows[0]?.eligible === true;
    }
    return res.json({
      reviews: rows,
      count: summary.count,
      average: Number(summary.average),
      canReview,
    });
  } catch (error) {
    console.error("Product review lookup failed:", error.message);
    return res.status(500).json({ message: "Could not load reviews." });
  }
};

const createReview = async (req, res) => {
  if (!isPositiveIntegerId(req.params.productId)) {
    return res
      .status(400)
      .json({ message: "Product ID must be a positive integer." });
  }
  const { rating, comment } = req.body || {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Choose a rating from 1 to 5." });
  }
  if (
    typeof comment !== "string" ||
    comment.trim().length < 5 ||
    comment.trim().length > 600
  ) {
    return res
      .status(400)
      .json({ message: "Write 5 to 600 characters about your experience." });
  }
  try {
    const result = await db.query(
      `INSERT INTO product_reviews (order_id, user_id, product_id, rating, comment)
       SELECT orders.id, $1, $2, $3, $4
       FROM orders JOIN order_items ON order_items.order_id = orders.id
       WHERE orders.user_id = $1 AND orders.status = 'Delivered' AND order_items.product_id = $2
         AND NOT EXISTS (
           SELECT 1 FROM product_reviews existing
           WHERE existing.order_id = orders.id AND existing.user_id = $1 AND existing.product_id = $2
         )
       ORDER BY orders.created_at DESC
       LIMIT 1
       RETURNING id, rating, comment, created_at AS "createdAt"`,
      [req.user.id, req.params.productId, rating, comment.trim()],
    );
    if (!result.rowCount) {
      return res
        .status(403)
        .json({
          message:
            "A review is available after a Delivered order for this product.",
        });
    }
    return res
      .status(201)
      .json({
        message: "Your verified purchase review was added.",
        review: result.rows[0],
      });
  } catch (error) {
    if (error.code === "23505")
      return res
        .status(409)
        .json({
          message: "You have already reviewed this product from that order.",
        });
    console.error("Review submission failed:", error.message);
    return res.status(500).json({ message: "Could not save your review." });
  }
};

module.exports = { getProductReviews, createReview };
