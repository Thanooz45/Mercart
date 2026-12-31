import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa";
import { apiUrl } from "../../api";
import "./FeaturedProducts.css";

function FeaturedProducts() {
  const [products, setProducts] = useState([]);
  const navigate = useNavigate();
  useEffect(() => {
    fetch(apiUrl("/api/products"))
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setProducts(data.slice(0, 4)))
      .catch(() => {});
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
      {products.length ? (
        <div className="featured-grid">
          {products.map((product, index) => (
            <Link
              to={`/products/${product.id}`}
              key={product.id}
              className="featured-card"
            >
              <div className="featured-card-media">
                <span className="featured-tag">
                  {product.is_sample ? "SAMPLE PRODUCT" : product.category}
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
