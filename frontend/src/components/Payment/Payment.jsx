import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaBoxOpen, FaCheckCircle, FaMoneyBillWave } from "react-icons/fa";
import Navbar from "../Navbar/Navbar";
import { notifyCartUpdated } from "../Navbar/Navbar";
import { apiUrl } from "../../api";
import "./Payment.css";

function Payment() {
  const navigate = useNavigate();
  const [address, setAddress] = useState(null);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      const value = JSON.parse(
        sessionStorage.getItem("mercart:shipping") || "null",
      );
      if (!value) {
        navigate("/checkout", { replace: true });
        return;
      }
      setAddress(value);
    } catch {
      navigate("/checkout", { replace: true });
      return;
    }
    fetch(apiUrl("/api/cart"), { credentials: "include" })
      .then((response) => response.json())
      .then(setCart)
      .catch(() => {});
  }, [navigate]);
  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0,
  );
  const placeOrder = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(apiUrl("/api/orders"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentMethod: "Cash on Delivery",
          shippingAddress: address,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(
          data.message || "Couldn’t place your order. Please try again.",
        );
        return;
      }
      sessionStorage.removeItem("mercart:shipping");
      notifyCartUpdated();
      navigate("/success", {
        state: { orderId: data.orderId, total: data.total },
        replace: true,
      });
    } catch {
      setError(
        "Couldn’t reach the store. Please check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <Navbar />
      <main className="payment-page">
        <div className="payment-heading">
          <span className="products-eyebrow">One last step</span>
          <h1>Review & place order</h1>
          <p>Payment happens when your parcel arrives.</p>
        </div>
        <div className="payment-layout">
          <section className="payment-card">
            <div className="payment-step-title">
              <span>2</span>
              <div>
                <h2>Payment method</h2>
                <p>Simple, secure, and no card details needed.</p>
              </div>
            </div>
            <div className="payment-method-selected">
              <div className="payment-method-icon">
                <FaMoneyBillWave />
              </div>
              <div>
                <b>Cash on Delivery</b>
                <small>Pay in cash when your order is delivered</small>
              </div>
              <FaCheckCircle className="payment-selected-check" />
            </div>
            <div className="payment-delivery-box">
              <FaBoxOpen />
              <span>
                <b>Delivery to</b>
                <small>
                  {address?.fullName}
                  <br />
                  {address?.address}, {address?.city}, {address?.state}{" "}
                  {address?.postalCode}
                  <br />
                  {address?.phone}
                </small>
              </span>
              <button onClick={() => navigate("/checkout")}>Edit</button>
            </div>
          </section>
          <aside className="payment-summary">
            <div className="payment-step-title">
              <span>3</span>
              <div>
                <h2>Order total</h2>
                <p>
                  {cart.length} {cart.length === 1 ? "item" : "items"}
                </p>
              </div>
            </div>
            <div className="payment-summary-items">
              {cart.map((item) => (
                <div key={item.id}>
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <b>
                    ₹
                    {(Number(item.price) * item.quantity).toLocaleString(
                      "en-IN",
                    )}
                  </b>
                </div>
              ))}
            </div>
            <div className="payment-summary-total">
              <span>Total due on delivery</span>
              <b>₹{total.toLocaleString("en-IN")}</b>
            </div>
            {error && (
              <p className="payment-error" role="alert">
                {error}
              </p>
            )}
            <button
              className="payment-place-order"
              onClick={placeOrder}
              disabled={loading || !cart.length}
            >
              {loading ? "Placing your order…" : "Place order"}
              <span>→</span>
            </button>
            <p className="payment-secure">
              Your order is protected from checkout to doorstep.
            </p>
          </aside>
        </div>
      </main>
    </>
  );
}
export default Payment;
