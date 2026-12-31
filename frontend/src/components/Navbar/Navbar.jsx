import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiUrl } from "../../api";
import {
  FaSearch,
  FaShoppingBag,
  FaHeart,
  FaUser,
  FaBox,
  FaBars,
  FaTimes,
  FaSignOutAlt,
} from "react-icons/fa";
import "./Navbar.css";

const CART_EVENT = "mercart:cart-updated";
export const notifyCartUpdated = () =>
  window.dispatchEvent(new Event(CART_EVENT));

const Navbar = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [name, setName] = useState("");

  useEffect(() => {
    try {
      setName(
        JSON.parse(localStorage.getItem("user") || "null")?.name?.split(
          " ",
        )[0] || "",
      );
    } catch {
      setName("");
    }
    const storedUser = localStorage.getItem("user");
    const refreshCart = async () => {
      if (!storedUser) {
        setCartCount(0);
        return;
      }
      try {
        const response = await fetch(apiUrl("/api/cart"), {
          credentials: "include",
        });
        if (response.ok)
          setCartCount(
            (await response.json()).reduce(
              (sum, item) => sum + Number(item.quantity),
              0,
            ),
          );
      } catch {
        /* Cart stays available if the network is offline. */
      }
    };
    refreshCart();
    window.addEventListener(CART_EVENT, refreshCart);
    return () => window.removeEventListener(CART_EVENT, refreshCart);
  }, []);

  const handleSearch = (event) => {
    event?.preventDefault();
    navigate(
      `/products${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ""}`,
    );
    setMenuOpen(false);
  };

  const handleLogout = async () => {
    try {
      await fetch(apiUrl("/api/auth/logout"), {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error(error);
    } finally {
      localStorage.removeItem("user");
      setMenuOpen(false);
      navigate("/login", { replace: true });
    }
  };

  return (
    <>
      <div className="announcement-bar">
        <span>Thoughtful finds, everyday prices</span>
        <span>
          Free delivery on every order <b>·</b> Cash on Delivery
        </span>
      </div>
      <header className="navbar">
        <Link className="navbar-logo" to="/home">
          <span className="brand-mark">
            <FaShoppingBag />
          </span>
          <span>
            mer<span>cart</span>
            <small>GOOD FINDS, MADE EASY</small>
          </span>
        </Link>
        <form className="navbar-search" onSubmit={handleSearch} role="search">
          <FaSearch aria-hidden="true" />
          <input
            type="search"
            placeholder="Search products, categories…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search products"
          />
          <button type="submit">Search</button>
        </form>
        <nav className="desktop-links" aria-label="Main navigation">
          <Link to="/products">Shop</Link>
          {name && (
            <>
              <Link to="/wishlist" className="nav-icon-link">
                <FaHeart />
                <span>Saved</span>
              </Link>
              <Link to="/orders" className="nav-icon-link">
                <FaBox />
                <span>Orders</span>
              </Link>
              <Link to="/profile" className="nav-icon-link">
                <FaUser />
                <span>{name}</span>
              </Link>
            </>
          )}
          <Link to="/cart" className="nav-cart">
            <FaShoppingBag />
            <span>Bag</span>
            <b>{cartCount}</b>
          </Link>
          {name ? (
            <button
              className="nav-signout"
              onClick={handleLogout}
              aria-label="Sign out"
            >
              <FaSignOutAlt />
            </button>
          ) : (
            <Link to="/login" className="nav-signin">
              Sign in
            </Link>
          )}
        </nav>
        <button
          className="menu-btn"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <FaTimes /> : <FaBars />}
        </button>
      </header>
      {menuOpen && (
        <div className="mobile-menu">
          <Link to="/products" onClick={() => setMenuOpen(false)}>
            Shop all
          </Link>
          <Link to="/cart" onClick={() => setMenuOpen(false)}>
            Shopping bag ({cartCount})
          </Link>
          {name ? (
            <>
              <Link to="/wishlist" onClick={() => setMenuOpen(false)}>
                Saved items
              </Link>
              <Link to="/orders" onClick={() => setMenuOpen(false)}>
                My orders
              </Link>
              <Link to="/profile" onClick={() => setMenuOpen(false)}>
                My account
              </Link>
              <button onClick={handleLogout}>
                <FaSignOutAlt /> Sign out
              </button>
            </>
          ) : (
            <Link to="/login" onClick={() => setMenuOpen(false)}>
              Sign in / Create account
            </Link>
          )}
        </div>
      )}
    </>
  );
};

export default Navbar;
