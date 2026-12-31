import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaLock, FaTruck } from "react-icons/fa";
import Navbar from "../Navbar/Navbar";
import { apiUrl } from "../../api";
import "./Checkout.css";

const emptyAddress = {
  fullName: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
};
function readAddress() {
  try {
    return {
      ...emptyAddress,
      ...JSON.parse(sessionStorage.getItem("mercart:shipping") || "{}"),
    };
  } catch {
    return emptyAddress;
  }
}
function Checkout() {
  const navigate = useNavigate();
  const [cart, setCart] = useState([]);
  const [address, setAddress] = useState(readAddress);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch(apiUrl("/api/cart"), { credentials: "include" })
      .then(async (response) => {
        if (response.status === 401) {
          navigate("/login");
          return;
        }
        const data = await response.json();
        if (response.ok) setCart(data);
      })
      .catch(() => setError("Couldn’t load your bag. Please try again."))
      .finally(() => setLoading(false));
  }, [navigate]);
  const total = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + Number(item.price) * Number(item.quantity),
        0,
      ),
    [cart],
  );
  const change = (event) =>
    setAddress((value) => ({
      ...value,
      [event.target.name]: event.target.value,
    }));
  const submit = (event) => {
    event.preventDefault();
    setError("");
    if (!cart.length) {
      setError("Your bag is empty. Add something before checkout.");
      return;
    }
    if (Object.values(address).some((value) => !value.trim())) {
      setError("Please complete every delivery field.");
      return;
    }
    if (!/^[+\d\s()-]{8,20}$/.test(address.phone)) {
      setError("Please enter a valid phone number.");
      return;
    }
    sessionStorage.setItem("mercart:shipping", JSON.stringify(address));
    navigate("/payment");
  };
  return (
    <>
      <Navbar />
      <main className="checkout-page">
        <div className="checkout-heading">
          <span className="products-eyebrow">Almost yours</span>
          <h1>Checkout</h1>
          <p>Tell us where to bring your good finds.</p>
        </div>
        <form className="checkout-layout" onSubmit={submit}>
          <section className="checkout-left">
            <div className="checkout-section-heading">
              <span className="checkout-step">1</span>
              <div>
                <h2>Delivery details</h2>
                <p>Where should we send your order?</p>
              </div>
            </div>
            <div className="checkout-fields">
              <label className="checkout-field checkout-field-wide">
                Full name
                <input
                  name="fullName"
                  value={address.fullName}
                  onChange={change}
                  autoComplete="name"
                  placeholder="Name on the delivery"
                  required
                />
              </label>
              <label className="checkout-field">
                Phone number
                <input
                  name="phone"
                  type="tel"
                  value={address.phone}
                  onChange={change}
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  required
                />
              </label>
              <label className="checkout-field checkout-field-wide">
                Street address
                <input
                  name="address"
                  value={address.address}
                  onChange={change}
                  autoComplete="street-address"
                  placeholder="House, street, area"
                  required
                />
              </label>
              <label className="checkout-field">
                City
                <input
                  name="city"
                  value={address.city}
                  onChange={change}
                  autoComplete="address-level2"
                  required
                />
              </label>
              <label className="checkout-field">
                State
                <input
                  name="state"
                  value={address.state}
                  onChange={change}
                  autoComplete="address-level1"
                  required
                />
              </label>
              <label className="checkout-field">
                Postal code
                <input
                  name="postalCode"
                  value={address.postalCode}
                  onChange={change}
                  autoComplete="postal-code"
                  required
                />
              </label>
            </div>
            <div className="checkout-assurance">
              <FaLock />
              <span>Your details are used to deliver this order securely.</span>
            </div>
          </section>
          <aside className="checkout-right">
            <div className="checkout-section-heading">
              <span className="checkout-step">2</span>
              <div>
                <h2>Your order</h2>
                <p>
                  {cart.length} {cart.length === 1 ? "item" : "items"} in your
                  bag
                </p>
              </div>
            </div>
            {loading ? (
              <p className="checkout-loading">Loading your bag…</p>
            ) : !cart.length ? (
              <div className="checkout-empty">
                Your bag is empty.
                <button type="button" onClick={() => navigate("/products")}>
                  Find something lovely
                </button>
              </div>
            ) : (
              <div className="checkout-items">
                {cart.map((item) => (
                  <div className="summary-item" key={item.id}>
                    <img src={item.image} alt="" />
                    <div>
                      <b>{item.name}</b>
                      <small>Qty {item.quantity}</small>
                    </div>
                    <strong>
                      ₹
                      {(Number(item.price) * item.quantity).toLocaleString(
                        "en-IN",
                      )}
                    </strong>
                  </div>
                ))}
              </div>
            )}
            <div className="checkout-totals">
              <div>
                <span>Subtotal</span>
                <b>₹{total.toLocaleString("en-IN")}</b>
              </div>
              <div>
                <span>Delivery</span>
                <b className="free-delivery">
                  <FaTruck /> Free
                </b>
              </div>
              <div className="checkout-grand-total">
                <span>Total</span>
                <strong>₹{total.toLocaleString("en-IN")}</strong>
              </div>
            </div>
            {error && (
              <p className="checkout-error" role="alert">
                {error}
              </p>
            )}
            <button
              className="checkout-continue"
              type="submit"
              disabled={loading || !cart.length}
            >
              Continue to payment <span>→</span>
            </button>
            <p className="checkout-cod-note">
              Payment is collected at delivery · Cash on Delivery
            </p>
          </aside>
        </form>
      </main>
    </>
  );
}
export default Checkout;
