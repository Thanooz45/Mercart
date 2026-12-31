import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaRegTrashAlt,
  FaShoppingBag,
  FaTruck,
} from "react-icons/fa";
import Navbar, { notifyCartUpdated } from "../Navbar/Navbar";
import BillPanel from "../BillPanel/BillPanel";
import { apiUrl } from "../../api";
import "./Cart.css";

function Cart() {
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);
  const navigate = useNavigate();
  const fetchCart = useCallback(async () => {
    try {
      const res = await fetch(apiUrl("/api/cart"), { credentials: "include" });
      if (res.status === 401) {
        navigate("/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Could not load your bag.");
      setCart(data);
    } catch {
      setNotice("Couldn’t load your bag. Please refresh and try again.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);
  useEffect(() => {
    fetchCart();
  }, [fetchCart]);
  const updateQuantity = async (id, quantity) => {
    if (quantity < 1) return;
    setBusyId(id);
    try {
      const res = await fetch(apiUrl(`/api/cart/${id}`), {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity }),
      });
      if (!res.ok) throw new Error();
      await fetchCart();
      notifyCartUpdated();
    } catch {
      setNotice("Couldn’t update this quantity. Please try again.");
    } finally {
      setBusyId(null);
    }
  };
  const removeItem = async (id) => {
    setBusyId(id);
    try {
      const res = await fetch(apiUrl(`/api/cart/${id}`), {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error();
      await fetchCart();
      notifyCartUpdated();
    } catch {
      setNotice("Couldn’t remove this item. Please try again.");
    } finally {
      setBusyId(null);
    }
  };
  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0,
  );
  return (
    <>
      <Navbar />
      <main className="cart-page">
        <div className="cart-heading">
          <div>
            <span className="products-eyebrow">Your good finds</span>
            <h1>Your shopping bag</h1>
            <p>
              {loading
                ? "Loading your bag…"
                : `${cart.length} ${cart.length === 1 ? "item" : "items"} saved for checkout`}
            </p>
          </div>
          <button onClick={() => navigate("/products")}>
            Keep exploring <FaArrowRight />
          </button>
        </div>
        {notice && (
          <p className="cart-notice" role="status">
            {notice}
          </p>
        )}
        {loading ? (
          <div className="cart-empty">Gathering your items…</div>
        ) : cart.length === 0 ? (
          <section className="cart-empty">
            <div>
              <FaShoppingBag />
            </div>
            <h2>Your bag is taking a little break.</h2>
            <p>Find something lovely to bring home.</p>
            <button onClick={() => navigate("/products")}>
              Explore the collection <FaArrowRight />
            </button>
          </section>
        ) : (
          <div className="cart-layout">
            <section className="cart-items">
              {cart.map((item) => (
                <article className="cart-card" key={item.id}>
                  <button
                    className="cart-product-image"
                    onClick={() => navigate(`/products/${item.productId}`)}
                  >
                    <img src={item.image} alt={item.name} />
                  </button>
                  <div className="cart-info">
                    <button
                      className="cart-item-name"
                      onClick={() => navigate(`/products/${item.productId}`)}
                    >
                      {item.name}
                    </button>
                    <span className="cart-item-category">
                      Item on your bill
                    </span>
                    <div className="cart-item-bottom">
                      <div className="quantity-box">
                        <button
                          disabled={busyId === item.id || item.quantity <= 1}
                          onClick={() =>
                            updateQuantity(item.id, Number(item.quantity) - 1)
                          }
                          aria-label={`Decrease ${item.name} quantity`}
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          disabled={busyId === item.id}
                          onClick={() =>
                            updateQuantity(item.id, Number(item.quantity) + 1)
                          }
                          aria-label={`Increase ${item.name} quantity`}
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="remove-btn"
                        disabled={busyId === item.id}
                        onClick={() => removeItem(item.id)}
                      >
                        <FaRegTrashAlt /> Remove
                      </button>
                      <strong>
                        ₹
                        {(Number(item.price) * item.quantity).toLocaleString(
                          "en-IN",
                        )}
                      </strong>
                    </div>
                  </div>
                </article>
              ))}
            </section>
            <BillPanel
              items={cart}
              total={total}
              title="Your shopping bill"
              actionLabel="Continue to checkout"
              onAction={() => navigate("/checkout")}
            />
          </div>
        )}
      </main>
    </>
  );
}
export default Cart;
