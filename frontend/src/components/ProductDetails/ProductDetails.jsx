import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  FaHeart,
  FaRegHeart,
  FaShoppingBag,
  FaTruck,
  FaShieldAlt,
} from "react-icons/fa";
import Navbar, { notifyCartUpdated } from "../Navbar/Navbar";
import { apiUrl } from "../../api";
import ProductCard from "../Products/ProductCard";
import "./ProductDetails.css";

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const backPath = location.state?.from || "/products";
  const [product, setProduct] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState("");
  const [reviewData, setReviewData] = useState({
    reviews: [],
    count: 0,
    average: 0,
    canReview: false,
  });
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewNotice, setReviewNotice] = useState("");
  useEffect(() => {
    fetch(apiUrl(`/api/products/${id}`))
      .then(async (res) => {
        if (!res.ok) throw new Error("This product is no longer available.");
        setProduct(await res.json());
      })
      .catch(() => setProduct(false))
      .finally(() => setLoading(false));
    fetch(apiUrl("/api/wishlist"), { credentials: "include" })
      .then((res) => (res.ok ? res.json() : []))
      .then((items) =>
        setWishlisted(
          items.some((item) => String(item.productId) === String(id)),
        ),
      )
      .catch(() => {});
    fetch(apiUrl("/api/products"))
      .then((res) => (res.ok ? res.json() : []))
      .then(setCatalog)
      .catch(() => {});
  }, [id]);
  const loadReviews = async () => {
    try {
      const response = await fetch(apiUrl(`/api/products/${id}/reviews`), {
        credentials: "include",
      });
      if (response.ok) setReviewData(await response.json());
    } catch {
      setReviewNotice("Couldn’t load customer reviews.");
    }
  };
  useEffect(() => {
    loadReviews();
  }, [id]);
  const submitReview = async (event) => {
    event.preventDefault();
    setReviewNotice("");
    try {
      const response = await fetch(apiUrl(`/api/products/${id}/reviews`), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });
      const data = await response.json();
      if (!response.ok) {
        setReviewNotice(data.message || "Couldn’t submit your review.");
        return;
      }
      setReviewComment("");
      setReviewNotice("Your review was added.");
      await loadReviews();
    } catch {
      setReviewNotice("Couldn’t reach the store.");
    }
  };
  const related =
    product &&
    catalog
      .filter(
        (item) =>
          String(item.id) !== String(product.id) &&
          item.category === product.category,
      )
      .concat(
        catalog.filter(
          (item) =>
            String(item.id) !== String(product.id) &&
            item.category !== product.category,
        ),
      )
      .slice(0, 4);
  const refreshWishlist = async () => {
    try {
      const response = await fetch(apiUrl("/api/wishlist"), {
        credentials: "include",
      });
      if (response.ok)
        setSavedIds(
          (await response.json()).map((item) => String(item.productId)),
        );
    } catch {}
  };
  useEffect(() => {
    refreshWishlist();
  }, [id]);
  const addToCart = async (goCheckout = false) => {
    setWorking(true);
    setNotice("");
    try {
      const response = await fetch(apiUrl("/api/cart"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401) navigate("/login");
        else setNotice(data.message || "Couldn’t add this item.");
        return;
      }
      notifyCartUpdated();
      if (goCheckout) navigate("/checkout");
      else {
        setNotice("Added to your bag. Lovely choice!");
        window.setTimeout(() => setNotice(""), 3000);
      }
    } catch {
      setNotice("Couldn’t reach the store. Please try again.");
    } finally {
      setWorking(false);
    }
  };
  const toggleWishlist = async () => {
    setWorking(true);
    try {
      const response = await fetch(
        apiUrl(wishlisted ? `/api/wishlist/${product.id}` : "/api/wishlist"),
        {
          method: wishlisted ? "DELETE" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          ...(!wishlisted
            ? { body: JSON.stringify({ productId: product.id }) }
            : {}),
        },
      );
      if (response.status === 401) {
        navigate("/login");
        return;
      }
      if (response.ok) {
        setWishlisted(!wishlisted);
        setNotice(
          wishlisted ? "Removed from saved items" : "Saved to your wishlist",
        );
        window.setTimeout(() => setNotice(""), 2600);
      }
    } finally {
      setWorking(false);
    }
  };
  if (loading)
    return (
      <>
        <Navbar />
        <main className="product-details-page">
          <p className="product-details-loading">Finding this product…</p>
        </main>
      </>
    );
  if (!product)
    return (
      <>
        <Navbar />
        <main className="product-details-page product-not-found">
          <h1>We can’t find that one.</h1>
          <button onClick={() => navigate("/products")}>
            Back to the collection
          </button>
        </main>
      </>
    );
  return (
    <>
      <Navbar />
      <main className="product-details-page">
        <button
          className="product-details-back"
          onClick={() => navigate(backPath)}
          type="button"
        >
          ← Back to{" "}
          {backPath === "/wishlist"
            ? "saved items"
            : backPath === "/cart"
              ? "your bag"
              : "the collection"}
        </button>
        <section className="product-details-shell">
          <div className="product-details-image-panel">
            <span className="details-photo-label">
              {product.is_sample ? "Sample item" : "MERCART PRODUCT"}
            </span>
            <img src={product.image} alt={product.name} />
          </div>
          <div className="product-details-info">
            <p className="product-details-category">{product.category}</p>
            <h1>{product.name}</h1>
            <p className="product-details-description">
              {product.description ||
                "A thoughtful find, picked for everyday living."}
            </p>
            <div className="details-price-row">
              <strong>₹{Number(product.price).toLocaleString("en-IN")}</strong>
              <span>Inclusive of all taxes</span>
            </div>
            <div className="product-details-quantity">
              <span>Quantity</span>
              <div>
                <button
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <b>{quantity}</b>
                <button
                  onClick={() => setQuantity((value) => value + 1)}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>
            <div className="product-details-actions">
              <button
                className="product-details-cart"
                onClick={() => addToCart(false)}
                disabled={working}
              >
                <FaShoppingBag /> Add to bag
              </button>
              <button
                className="product-details-buy"
                onClick={() => addToCart(true)}
                disabled={working}
              >
                Buy now
              </button>
              <button
                className="details-wishlist"
                onClick={toggleWishlist}
                disabled={working}
                aria-label={
                  wishlisted ? "Remove from wishlist" : "Save to wishlist"
                }
              >
                {wishlisted ? <FaHeart /> : <FaRegHeart />}
              </button>
            </div>
            {notice && (
              <p className="details-notice" role="status">
                {notice}
              </p>
            )}
            <div className="product-details-benefits">
              <span>
                <FaTruck />
                <b>Free delivery</b>
                <small>On this order</small>
              </span>
              <span>
                <FaShieldAlt />
                <b>Easy checkout</b>
                <small>Cash on Delivery</small>
              </span>
            </div>
          </div>
        </section>
        <section className="product-reviews" aria-labelledby="reviews-heading">
          <h2 id="reviews-heading">Customer reviews</h2>
          {reviewData.count ? (
            <p>
              Average {Number(reviewData.average).toFixed(1)} out of 5 from{" "}
              {reviewData.count} {reviewData.count === 1 ? "review" : "reviews"}
              .
            </p>
          ) : (
            <p>No customer reviews yet.</p>
          )}
          {reviewData.reviews.map((review) => (
            <article key={review.id}>
              <b>Rating {review.rating} out of 5</b>
              <p>{review.comment}</p>
            </article>
          ))}
          {reviewData.canReview && (
            <form onSubmit={submitReview}>
              <label htmlFor="review-rating">Your rating</label>
              <select
                id="review-rating"
                value={reviewRating}
                onChange={(event) =>
                  setReviewRating(Number(event.target.value))
                }
              >
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating} out of 5
                  </option>
                ))}
              </select>
              <label htmlFor="review-comment">Your review</label>
              <textarea
                id="review-comment"
                minLength={5}
                maxLength={600}
                required
                value={reviewComment}
                onChange={(event) => setReviewComment(event.target.value)}
              />
              <button type="submit">Submit review</button>
            </form>
          )}
          {reviewNotice && <p role="status">{reviewNotice}</p>}
        </section>
        {related?.length > 0 && (
          <section className="related-products">
            <div className="section-heading">
              <div>
                <span className="eyebrow">More to explore</span>
                <h2>
                  Customers also <em>liked.</em>
                </h2>
                <p>More thoughtful finds from Mercart.</p>
              </div>
              <button
                className="section-link"
                onClick={() =>
                  navigate(
                    `/products?category=${encodeURIComponent(product.category)}`,
                  )
                }
              >
                More {product.category} <span aria-hidden="true">→</span>
              </button>
            </div>
            <div className="products-grid">
              {related.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  wishlisted={savedIds.includes(String(item.id))}
                  refreshWishlist={refreshWishlist}
                />
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
export default ProductDetails;
