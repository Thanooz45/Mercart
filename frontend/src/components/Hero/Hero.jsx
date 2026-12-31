import { useNavigate } from "react-router-dom";
import { FaArrowRight, FaCheck, FaStar } from "react-icons/fa";
import "./Hero.css";

const Hero = () => {
  const navigate = useNavigate();
  return (
    <section className="hero">
      <div className="hero-copy">
        <span className="hero-tag">
          <FaStar /> A little delight in every delivery
        </span>
        <h1>
          Good finds.
          <br />
          <em>Great everyday.</em>
        </h1>
        <p>
          From the things you need to the things you didn’t know you needed.
          Find your next favourite right here.
        </p>
        <div className="hero-actions">
          <button onClick={() => navigate("/products")}>
            Explore the collection <FaArrowRight />
          </button>
          <button
            className="hero-text-link"
            onClick={() => navigate("/products?category=Home")}
          >
            Shop home essentials
          </button>
        </div>
        <div className="hero-proof">
          <span>
            <i>
              <FaCheck />
            </i>{" "}
            Curated for everyday
          </span>
          <span>
            <i>
              <FaCheck />
            </i>{" "}
            Free delivery
          </span>
        </div>
      </div>
      <div className="hero-visual">
        <img
          src="https://images.pexels.com/photos/5632402/pexels-photo-5632402.jpeg?auto=compress&cs=tinysrgb&w=1200"
          alt="A curated selection of lifestyle products"
        />
        <div className="hero-note">
          <span>YOUR NEXT FAVOURITE</span>
          <b>is waiting to be found.</b>
        </div>
        <div className="hero-orbit">M</div>
      </div>
    </section>
  );
};
export default Hero;
