import "./MobileBottomNav.css";

import { Link, useLocation } from "react-router-dom";

import {
  FaHome,
  FaHeart,
  FaShoppingCart,
  FaStore,
  FaUser,
} from "react-icons/fa";

function MobileBottomNav() {
  const location = useLocation();
  let signedIn = false;
  try {
    signedIn = Boolean(JSON.parse(localStorage.getItem("user") || "null"));
  } catch {
    signedIn = false;
  }
  const hiddenRoutes = ["/login", "/register"];

  if (hiddenRoutes.includes(location.pathname) || !signedIn) {
    return null;
  }

  return (
    <div className="mobile-bottom-nav">
      <Link
        to="/home"
        className={location.pathname === "/home" ? "active" : ""}
      >
        <FaHome />
        <span>Home</span>
      </Link>

      <Link
        to="/products"
        className={location.pathname.startsWith("/products") ? "active" : ""}
      >
        <FaStore />
        <span>Shop</span>
      </Link>

      <Link
        to="/wishlist"
        className={location.pathname === "/wishlist" ? "active" : ""}
      >
        <FaHeart />
        <span>Saved</span>
      </Link>

      <Link
        to="/cart"
        className={location.pathname === "/cart" ? "active" : ""}
      >
        <FaShoppingCart />
        <span>Cart</span>
      </Link>

      <Link
        to="/profile"
        className={location.pathname === "/profile" ? "active" : ""}
      >
        <FaUser />
        <span>Account</span>
      </Link>
    </div>
  );
}

export default MobileBottomNav;
