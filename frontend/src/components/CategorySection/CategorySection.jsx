import { useNavigate } from "react-router-dom";
import {
  FaLaptop,
  FaTshirt,
  FaCouch,
  FaFootballBall,
  FaBook,
  FaArrowRight,
} from "react-icons/fa";
import "./CategorySection.css";
const categories = [
  { name: "Electronics", icon: <FaLaptop />, note: "Tech for your day" },
  { name: "Fashion", icon: <FaTshirt />, note: "Everyday favourites" },
  { name: "Home", icon: <FaCouch />, note: "Make room for cosy" },
  { name: "Sports", icon: <FaFootballBall />, note: "Move your way" },
  { name: "Books", icon: <FaBook />, note: "One more chapter" },
];
function CategorySection() {
  const navigate = useNavigate();
  return (
    <section className="categories">
      <div className="section-heading">
        <div>
          <span className="eyebrow">A good place to start</span>
          <h2>
            Find your kind of <em>good.</em>
          </h2>
          <p>Little discoveries across the things you love.</p>
        </div>
        <button className="section-link" onClick={() => navigate("/products")}>
          View everything <FaArrowRight />
        </button>
      </div>
      <div className="category-grid">
        {categories.map((item, index) => (
          <button
            key={item.name}
            className={`category-card category-tone-${index}`}
            onClick={() =>
              navigate(`/products?category=${encodeURIComponent(item.name)}`)
            }
          >
            <span className="category-icon">{item.icon}</span>
            <span className="category-label">
              <b>{item.name}</b>
              <small>{item.note}</small>
            </span>
            <FaArrowRight className="category-arrow" />
          </button>
        ))}
      </div>
    </section>
  );
}
export default CategorySection;
