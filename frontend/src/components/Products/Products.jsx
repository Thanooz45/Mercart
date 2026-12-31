import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import "./Products.css";
import ProductCard from "./ProductCard";
import Navbar from "../Navbar/Navbar";
import { apiUrl } from "../../api";

function Products() {
  const [products, setProducts] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sortBy, setSortBy] = useState("");
  const [loading, setLoading] = useState(true);

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    setSearch(searchParams.get("search") || "");
    setCategory(searchParams.get("category") || "All");
  }, [searchParams]);

  const fetchWishlist = async () => {
    try {
      const res = await fetch(apiUrl("/api/wishlist"), {
        credentials: "include",
      });

      if (res.ok) {
        const data = await res.json();
        setWishlist(data.map((item) => item.productId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const productRes = await fetch(apiUrl("/api/products"));
        const productData = await productRes.json();

        setProducts(productData);
        await fetchWishlist();
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredProducts = products
    .filter((product) => {
      const matchCategory =
        category === "All" ||
        product.category.toLowerCase() === category.toLowerCase();

      const matchSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.category.toLowerCase().includes(search.toLowerCase());

      return matchCategory && matchSearch;
    })
    .sort((a, b) => {
      if (sortBy === "low") return a.price - b.price;
      if (sortBy === "high") return b.price - a.price;
      return 0;
    });

  return (
    <>
      <Navbar />

      <main className="products">
        <div className="products-header">
          <div>
            <span className="products-eyebrow">
              A little something for everyone
            </span>
            <h1>Explore the collection</h1>
            <p>
              {loading
                ? "Finding the good stuff…"
                : `${filteredProducts.length} thoughtful ${filteredProducts.length === 1 ? "find" : "finds"} to explore`}
            </p>
          </div>
        </div>
        <div className="products-controls">
          <div className="products-top">
            <input
              type="search"
              placeholder="Search by product or category…"
              className="search-box"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Filter products"
            />
          </div>
          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="sort-select"
            aria-label="Sort products"
          >
            <option value="">Featured first</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </div>
        <div className="category-bar" aria-label="Filter by category">
          {["All", "Electronics", "Fashion", "Home", "Sports", "Books"].map(
            (cat) => (
              <button
                key={cat}
                className={category === cat ? "active" : ""}
                onClick={() => {
                  setCategory(cat);
                  navigate(
                    cat === "All"
                      ? search
                        ? `/products?search=${encodeURIComponent(search)}`
                        : "/products"
                      : `/products?category=${encodeURIComponent(cat)}${search ? `&search=${encodeURIComponent(search)}` : ""}`,
                  );
                }}
              >
                {cat}
              </button>
            ),
          )}
        </div>
        <div className="products-grid">
          {loading ? (
            <div className="products-empty">Loading products…</div>
          ) : filteredProducts.length === 0 ? (
            <div className="products-empty">
              {products.length
                ? "No finds match your search just yet."
                : "We couldn’t load the collection. Please try again."}
              <button
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                  navigate("/products");
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                wishlisted={wishlist.includes(product.id)}
                refreshWishlist={fetchWishlist}
              />
            ))
          )}
        </div>
      </main>
    </>
  );
}

export default Products;
