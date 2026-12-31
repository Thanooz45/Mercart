import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa";
import { apiUrl } from "../../api";
import "./FeaturedProducts.css";

function FeaturedProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    fetch(apiUrl("/api/products"))
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load products");
        setProducts((await res.json()).slice(0, 4));
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);
  return (
    <section className="featured-products">
      <div className="section-heading">
        <div>
          <span className="eyebrow">The ones we love</span>
          <h2>
            Worth a closer <em>look.</em>
          </h2>
          <p>Some everyday favourites to get you started.</p>
        </div>
        <button className="section-link" onClick={() => navigate("/products")}>
          Shop all finds <FaArrowRight />
        </button>
      </div>
      {loading ? (
        <div className="featured-empty" role="status">
          Loading products…
        </div>
      ) : error ? (
        <div className="featured-empty" role="alert">
          Products could not load. Please refresh to try again.
        </div>
      ) : products.length ? (
        <div className="featured-grid">
          {products.map((product, index) => (
            <Link
              to={`/products/${product.id}`}
              key={product.id}
              className="featured-card"
            >
              <div className="featured-card-media">
                <span className="featured-tag">
                  {product.is_sample ? "Sample item" : product.category}
                </span>
                <img src={product.image} alt={product.name} loading="lazy" />
                <span className="featured-quick">
                  Discover <FaArrowRight />
                </span>
              </div>
              <div className="featured-card-body">
                <span className="featured-category">{product.category}</span>
                <h3>{product.name}</h3>
                <div className="featured-card-bottom">
                  <b className="featured-price">
                    ₹{Number(product.price).toLocaleString("en-IN")}
                  </b>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="featured-empty">
          We’re refreshing the shelves. Please check back in a moment.
        </div>
      )}
    </section>
  );
}
export default FeaturedProducts;
