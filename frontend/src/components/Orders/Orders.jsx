import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowRight, FaBoxOpen } from "react-icons/fa";
import Navbar from "../Navbar/Navbar";
import { apiUrl } from "../../api";
import "./Orders.css";
function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  useEffect(() => {
    fetch(apiUrl("/api/orders"), { credentials: "include" })
      .then(async (res) => {
        if (res.status === 401) {
          navigate("/login");
          return;
        }
        const data = await res.json();
        if (res.ok) setOrders(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [navigate]);
  return (
    <>
      <Navbar />
      <main className="orders-page">
        <div className="orders-heading">
          <span className="products-eyebrow">The good things on their way</span>
          <h1>My orders</h1>
          <p>Every order, all in one place.</p>
        </div>
        {loading ? (
          <div className="orders-empty">Loading your orders…</div>
        ) : orders.length === 0 ? (
          <section className="orders-empty">
            <div>
              <FaBoxOpen />
            </div>
            <h2>No orders just yet.</h2>
            <p>Your next good find is waiting.</p>
            <button onClick={() => navigate("/products")}>
              Start exploring <FaArrowRight />
            </button>
          </section>
        ) : (
          <div className="orders-list">
            {orders.map((order) => (
              <button
                className="order-card"
                key={order.id}
                onClick={() => navigate(`/orders/${order.id}`)}
              >
                <span className="order-card-icon">
                  <FaBoxOpen />
                </span>
                <span className="order-card-main">
                  <b>Order #{order.id}</b>
                  <small>
                    {new Date(order.created_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}{" "}
                    · {order.payment_method}
                  </small>
                </span>
                <span className="order-card-total">
                  <b>₹{Number(order.total).toLocaleString("en-IN")}</b>
                  <small className="status">{order.status}</small>
                </span>
                <FaArrowRight className="order-card-arrow" />
              </button>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
export default Orders;
