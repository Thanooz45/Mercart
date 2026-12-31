import { Link, useNavigate } from "react-router-dom";
import { FaHeart, FaRegHeart, FaShoppingCart } from "react-icons/fa";
import { apiUrl } from "../../api";
import { useState } from "react";
import { notifyCartUpdated } from "../Navbar/Navbar";
import "./ProductCard.css";

function ProductCard({ product, wishlisted, refreshWishlist }) {
  const navigate = useNavigate();
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const toggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      let response;

      if (wishlisted) {
        response = await fetch(apiUrl(`/api/wishlist/${product.id}`), {
          method: "DELETE",
          credentials: "include",
        });
      } else {
        response = await fetch(apiUrl("/api/wishlist"), {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            productId: product.id,
          }),
        });
      }

      if (response.ok) {
        refreshWishlist();
      } else if (response.status === 401) {
        navigate("/login");
      } else {
        const data = await response.json();
        setNotice(
          response.status === 401
            ? "Sign in to save favourites"
            : data.message || "Could not update wishlist",
        );
        window.setTimeout(() => setNotice(""), 2400);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const addToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      setAdding(true);
      const response = await fetch(apiUrl("/api/cart"), {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: product.id,
          quantity: 1,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        notifyCartUpdated();
        setNotice("Added to your bag");
      } else if (response.status === 401) navigate("/login");
      else setNotice(data.message || "Could not add item");
      window.setTimeout(() => setNotice(""), 2400);
    } catch (err) {
      console.error(err);
      setNotice("Could not reach the store");
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="store-product-card">
      <button
        className="store-wishlist-btn"
        onClick={toggleWishlist}
        aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
        type="button"
      >
        {wishlisted ? <FaHeart /> : <FaRegHeart />}
      </button>

      <Link to={`/products/${product.id}`} className="store-product-link">
        <div className="store-product-media">
          <img
            src={product.image}
            alt={product.name}
            className="store-product-image"
            loading="lazy"
          />
          {product.is_sample && (
            <span className="product-sample-marker">Sample product</span>
          )}
        </div>

        <div className="store-product-info">
          <h3 className="store-product-title" title={product.name}>
            {product.name}
          </h3>

          <p className="store-product-category">{product.category}</p>

          <span className="store-product-price">
            ₹{Number(product.price).toLocaleString("en-IN")}
          </span>
        </div>
      </Link>

      <button
        className="store-cart-btn"
        onClick={addToCart}
        type="button"
        disabled={adding}
      >
        <FaShoppingCart aria-hidden="true" />{" "}
        {adding ? "Adding…" : "Add to bag"}
      </button>
      {notice && (
        <div className="product-card-notice" role="status">
          {notice}
        </div>
      )}
    </article>
  );
}

export default ProductCard;
