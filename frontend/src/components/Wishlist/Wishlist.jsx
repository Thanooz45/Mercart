import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaHeart,
  FaRegTrashAlt,
  FaShoppingBag,
} from "react-icons/fa";
import Navbar, { notifyCartUpdated } from "../Navbar/Navbar";
import { apiUrl } from "../../api";
import "./Wishlist.css";
function Wishlist() {
  const [wishlist, setWishlist] = useState([]);
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();
  const fetchWishlist = useCallback(async () => {
    try {
      const res = await fetch(apiUrl("/api/wishlist"), {
        credentials: "include",
      });
      if (res.status === 401) {
        navigate("/login");
        return;
      }
      const data = await res.json();
      if (res.ok) setWishlist(data);
    } catch {
      setNotice("Couldn’t load your saved items.");
    }
  }, [navigate]);
  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);
  const removeWishlist = async (productId) => {
    try {
      const res = await fetch(apiUrl(`/api/wishlist/${productId}`), {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) fetchWishlist();
      else setNotice("Couldn’t remove this item.");
    } catch {
      setNotice("Couldn’t reach the store.");
    }
  };
  const addToCart = async (productId) => {
    try {
      const res = await fetch(apiUrl("/api/cart"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      if (res.ok) {
        notifyCartUpdated();
        setNotice("Added to your bag.");
      } else if (res.status === 401) navigate("/login");
      else setNotice("Couldn’t add this item.");
    } catch {
      setNotice("Couldn’t reach the store.");
    }
  };
  return (
    <>
      <Navbar />
      <main className="wishlist-page">
        <div className="wishlist-heading">
          <div>
            <span className="products-eyebrow">Keep the good ones close</span>
            <h1>Your saved finds</h1>
            <p>
              {wishlist.length}{" "}
              {wishlist.length === 1 ? "favourite" : "favourites"}
            </p>
          </div>
          <button onClick={() => navigate("/products")}>
            Explore more <FaArrowRight />
          </button>
        </div>
        {notice && (
          <p className="wishlist-notice" role="status">
            {notice}
          </p>
        )}
        {wishlist.length === 0 ? (
          <section className="wishlist-empty">
            <div>
              <FaHeart />
            </div>
            <h2>Your wishlist is waiting.</h2>
            <p>Tap the heart on anything you love to save it here.</p>
            <button onClick={() => navigate("/products")}>
              Find your favourites <FaArrowRight />
            </button>
          </section>
        ) : (
          <div className="wishlist-grid">
            {wishlist.map((item) => (
              <article className="wishlist-card" key={item.id}>
                <button
                  className="wishlist-image"
                  onClick={() => navigate(`/products/${item.productId}`)}
                >
                  <img src={item.image} alt={item.name} />
                </button>
                <div className="wishlist-card-copy">
                  <span>{item.category}</span>
                  <button
                    className="wishlist-name"
                    onClick={() => navigate(`/products/${item.productId}`)}
                  >
                    {item.name}
                  </button>
                  <strong>₹{Number(item.price).toLocaleString("en-IN")}</strong>
                </div>
                <div className="wishlist-card-actions">
                  <button onClick={() => addToCart(item.productId)}>
                    <FaShoppingBag /> Add to bag
                  </button>
                  <button
                    className="wishlist-remove"
                    onClick={() => removeWishlist(item.productId)}
                    aria-label={`Remove ${item.name}`}
                  >
                    <FaRegTrashAlt />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
export default Wishlist;
