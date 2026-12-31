import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../Navbar/Navbar";
import { apiUrl } from "../../api";
import "./SharedWishlist.css";

export default function SharedWishlist() {
  const { token } = useParams();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch(apiUrl(`/api/wishlist/shared/${token}`))
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok)
          throw new Error(data.message || "This link is unavailable.");
        setItems(data.items || []);
      })
      .catch((err) => setError(err.message));
  }, [token]);
  return (
    <>
      <Navbar />
      <main className="shared-wishlist">
        <h1>A shared wishlist</h1>
        <p>Read-only picks from Mercart.</p>
        {items === null && !error && <p>Loading saved items…</p>}
        {error && <p role="alert">{error}</p>}
        {items?.length === 0 && <p>This wishlist has no items.</p>}
        <div className="products-grid">
          {items?.map((item) => (
            <article className="shared-wishlist-item" key={item.id}>
              <Link to={`/products/${item.productId}`}>
                <img src={item.image} alt={item.name} />
                <h2>{item.name}</h2>
              </Link>
              <p>{item.category}</p>
              <strong>₹{Number(item.price).toLocaleString("en-IN")}</strong>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
