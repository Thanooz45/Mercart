import { useCallback, useEffect, useState } from "react";
import Navbar from "../Navbar/Navbar";
import { apiUrl } from "../../api";
import "./Admin.css";

const statuses = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
export default function Admin() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      const res = await fetch(apiUrl("/api/admin/orders"), {
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Couldn’t load orders.");
      setOrders(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const update = async (id, status) => {
    setError("");
    setNotice("");
    try {
      const res = await fetch(apiUrl(`/api/admin/orders/${id}/status`), {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Couldn’t update order.");
      setNotice(`Order #${id} updated.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <>
      <Navbar />
      <main className="admin-page">
        <h1>Order desk</h1>
        <p>Update order status. Changes are recorded in each order timeline.</p>
        {loading && <p>Loading orders…</p>}
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {!loading && !error && orders.length === 0 && <p>No orders yet.</p>}
        <div className="admin-orders">
          {orders.map((order) => (
            <article key={order.id}>
              <div>
                <h2>Order #{order.id}</h2>
                <p>
                  {order.customerName} · ₹
                  {Number(order.total).toLocaleString("en-IN")}
                </p>
                <p>{new Date(order.createdAt).toLocaleString("en-IN")}</p>
              </div>
              <label>
                Status for order #{order.id}
                <select
                  value={order.status}
                  onChange={(event) => update(order.id, event.target.value)}
                >
                  {statuses.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </label>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
