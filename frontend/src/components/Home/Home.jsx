import { useEffect, useState } from "react";
import { FaBoxOpen, FaHeart, FaLock, FaRegSmile } from "react-icons/fa";
import Navbar from "../Navbar/Navbar";
import Hero from "../Hero/Hero";
import CategorySection from "../CategorySection/CategorySection";
import FeaturedProducts from "../FeaturedProducts/FeaturedProducts";
import BudgetBagBuilder from "../BudgetBagBuilder/BudgetBagBuilder";
import Footer from "../Footer/Footer";
import { apiUrl } from "../../api";
import "./Home.css";

const Home = () => {
  const [user, setUser] = useState(null);
  useEffect(() => {
    if (!localStorage.getItem("user")) return;
    fetch(apiUrl("/api/user/profile"), { credentials: "include" })
      .then(async (response) => {
        if (response.ok) setUser(await response.json());
      })
      .catch(() => {});
  }, []);
  return (
    <div className="home-page">
      <Navbar user={user} />
      <Hero />
      <BudgetBagBuilder />
      <FeaturedProducts />
      <section className="promise-strip">
        <div>
          <FaBoxOpen />
          <span>
            <b>Free delivery</b>
            <small>On every order</small>
          </span>
        </div>
        <i />
        <div>
          <FaHeart />
          <span>
            <b>Save what you love</b>
            <small>Your favourites, together</small>
          </span>
        </div>
        <i />
        <div>
          <FaLock />
          <span>
            <b>Checkout with ease</b>
            <small>Cash on Delivery available</small>
          </span>
        </div>
        <i />
        <div>
          <FaRegSmile />
          <span>
            <b>Here to help</b>
            <small>Ask our shopping assistant</small>
          </span>
        </div>
      </section>
      <CategorySection />
      <Footer />
    </div>
  );
};
export default Home;
