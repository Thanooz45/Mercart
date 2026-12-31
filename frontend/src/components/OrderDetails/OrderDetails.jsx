import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FaArrowLeft, FaBoxOpen, FaMapMarkerAlt } from "react-icons/fa";
import Navbar from "../Navbar/Navbar";
import { apiUrl } from "../../api";
import "./OrderDetails.css";
function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeline, setTimeline] = useState([]);
  const [notice, setNotice] = useState("");
  const load = async () => {
    const [orderRes, timelineRes] = await Promise.all([
      fetch(apiUrl(`/api/orders/${id}`), { credentials: "include" }),
      fetch(apiUrl(`/api/orders/${id}/timeline`), { credentials: "include" }),
    ]);
    if (orderRes.status === 401) {
      navigate("/login");
      return;
    }
    const data = await orderRes.json();
    if (orderRes.ok) setItems(data);
    else setNotice(data.message || "Couldn’t load this order.");
    if (timelineRes.ok) setTimeline(await timelineRes.json());
  };
  useEffect(() => {
    load()
      .catch(() => setNotice("Couldn’t reach the store."))
      .finally(() => setLoading(false));
  }, [id, navigate]);
  const cancelOrder = async () => {
    setNotice("");
    try {
      const response = await fetch(apiUrl(`/api/orders/${id}/cancel`), {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) {
        setNotice(data.message || "Couldn’t cancel this order.");
        return;
      }
      setNotice("Order cancelled.");
      await load();
    } catch {
      setNotice("Couldn’t reach the store.");
    }
  };
  const order = items[0];
  return (
    <>
      <Navbar />
      <main className="order-details-page">
        <button className="order-back" onClick={() => navigate("/orders")}>
          <FaArrowLeft /> Back to my orders
        </button>
        {loading ? (
          <div className="order-details-empty">Loading order…</div>
        ) : !order ? (
          <div className="order-details-empty">
            <h2>We couldn’t find that order.</h2>
            <button onClick={() => navigate("/orders")}>See all orders</button>
          </div>
        ) : (
          <>
            <div className="order-details-heading">
              <span className="products-eyebrow">
                Thanks for shopping with Mercart
              </span>
              <h1>Order #{order.orderId}</h1>
              <p>Placed {new Date(order.created_at).toLocaleString("en-IN")}</p>
            </div>
            <section className="order-status-banner">
              <span>
                <FaBoxOpen />
              </span>
              <div>
                <b>{order.status}</b>
                <small>Payment: {order.payment_method}</small>
              </div>
              <strong>₹{Number(order.total).toLocaleString("en-IN")}</strong>
            </section>
            {notice && <p role="status">{notice}</p>}
            <section className="order-timeline">
              <h2>Order updates</h2>
              {timeline.map((entry, index) => (
                <p key={`${entry.status}-${index}`}>
                  <b>{entry.status}</b> ·{" "}
                  {new Date(entry.createdAt).toLocaleString("en-IN")}
                </p>
              ))}
              {order.status === "Pending" && (
                <button type="button" onClick={cancelOrder}>
                  Cancel pending order
                </button>
              )}
            </section>
            <div className="order-detail-columns">
              <section className="order-products">
                <h2>In this order</h2>
                {items.map((item) => (
                  <article className="order-product" key={item.productId}>
                    <img src={item.image} alt={item.name} />
                    <div>
                      <b>{item.name}</b>
                      <small>
                        ₹{Number(item.price).toLocaleString("en-IN")} ×{" "}
                        {item.quantity}
                      </small>
                    </div>
                    <strong>
                      ₹
                      {(Number(item.price) * item.quantity).toLocaleString(
                        "en-IN",
                      )}
                    </strong>
                  </article>
                ))}
              </section>
              <aside className="order-address">
                <h2>
                  <FaMapMarkerAlt /> Delivery address
                </h2>
                <b>{order.shipping_name || "Delivery details"}</b>
                <p>
                  {order.shipping_address}
                  <br />
                  {order.shipping_city}, {order.shipping_state}{" "}
                  {order.shipping_postal_code}
                  <br />
                  {order.shipping_phone}
                </p>
              </aside>
            </div>
          </>
        )}
      </main>
    </>
  );
}
export default OrderDetails;
