import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowRight, FaSearch } from "react-icons/fa";
import "./Hero.css";

const Hero = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const submit = (event) => {
    event.preventDefault();
    const query = search.trim();
    navigate(`/products${query ? `?search=${encodeURIComponent(query)}` : ""}`);
  };
  return (
    <section className="hero">
      <div className="hero-copy">
        <span className="hero-tag">A clear bill. A good find.</span>
        <h1>
          Good things,
          <br />
          priced clearly.
        </h1>
        <p>
          Shop the things you need, see every price, and keep your running total
          in view.
        </p>
        <form className="hero-search" role="search" onSubmit={submit}>
          <FaSearch aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="What are you looking for?"
            aria-label="Search products"
          />
          <button type="submit">Search</button>
        </form>
        <button
          className="hero-shop-link"
          onClick={() => navigate("/products")}
        >
          Browse all products <FaArrowRight aria-hidden="true" />
        </button>
      </div>
      <div className="hero-visual">
        <img
          src="https://images.pexels.com/photos/5632402/pexels-photo-5632402.jpeg?auto=compress&cs=tinysrgb&w=1200"
          alt="Everyday goods arranged for shopping"
        />
        <div className="hero-note">
          <span>THE MERCART WAY</span>
          <b>Every item, every rupee, on the bill.</b>
        </div>
      </div>
    </section>
  );
};
export default Hero;
