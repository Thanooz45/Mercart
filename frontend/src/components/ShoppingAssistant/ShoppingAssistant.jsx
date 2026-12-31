import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowRight, FaPaperPlane, FaRobot, FaTimes } from "react-icons/fa";
import { apiUrl } from "../../api";
import "./ShoppingAssistant.css";

const quickPrompts = [
  "Help me find a product",
  "How does delivery work?",
  "Track my order",
];
const money = (value) => `₹${Number(value).toLocaleString("en-IN")}`;

function ShoppingAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [products, setProducts] = useState([]);
  const [messages, setMessages] = useState([
    {
      id: 1,
      from: "bot",
      text: "Hi! I’m your Mercart shopping assistant. Tell me what you’re looking for, or ask about your cart, orders, or delivery.",
    },
  ]);
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    fetch(apiUrl("/api/products"))
      .then((response) => (response.ok ? response.json() : []))
      .then(setProducts)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (open)
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, open, busy]);

  const replyTo = async (text) => {
    const query = text.toLowerCase();
    const add = (message) =>
      setMessages((current) => [
        ...current,
        { id: Date.now() + Math.random(), from: "bot", ...message },
      ]);
    if (/track|order status|my order|recent order/.test(query)) {
      add({
        text: "Your order history is in My orders. Open an order to see its items and current status.",
        link: { to: "/orders", label: "View my orders" },
      });
      return;
    }
    if (/cart|checkout|buy|purchase/.test(query)) {
      add({
        text: "I can take you straight to your cart to review quantities and continue to checkout.",
        link: { to: "/cart", label: "Open my cart" },
      });
      return;
    }
    if (/wishlist|saved|save for later|favourite/.test(query)) {
      add({
        text: "Your saved products are collected in your wishlist.",
        link: { to: "/wishlist", label: "View wishlist" },
      });
      return;
    }
    if (/return|refund|exchange/.test(query)) {
      add({
        text: "Mercart’s return and refund terms haven’t been added yet. Please check with the store before placing an order. I can still help you browse or review an existing order.",
      });
      return;
    }
    if (
      /deliver|shipping|ship|return|refund|payment|cash on delivery|cod/.test(
        query,
      )
    ) {
      add({
        text: "Mercart currently supports Cash on Delivery. Delivery is free in checkout. For an order you already placed, open My orders to check its status. Need a product recommendation too? Tell me a category or budget.",
      });
      return;
    }
    let candidates = products;
    const category = products.find((product) =>
      query.includes(product.category.toLowerCase()),
    );
    if (category)
      candidates = products.filter(
        (product) => product.category === category.category,
      );
    const budget = query.match(
      /(?:under|below|less than|upto|up to)\s*(?:₹|rs\.?\s*)?(\d[\d,]*)/i,
    );
    if (budget)
      candidates = candidates.filter(
        (product) =>
          Number(product.price) <= Number(budget[1].replaceAll(",", "")),
      );
    const words = query
      .split(/[^a-z0-9]+/)
      .filter(
        (word) =>
          word.length > 3 &&
          ![
            "find",
            "show",
            "want",
            "need",
            "looking",
            "product",
            "products",
            "under",
            "below",
            "with",
            "for",
            "shop",
          ].includes(word),
      );
    if (!category && words.length) {
      const matched = candidates.filter((product) =>
        `${product.name} ${product.description || ""} ${product.category}`
          .toLowerCase()
          .includes(words[0]),
      );
      if (matched.length) candidates = matched;
    }
    if (budget || category || candidates.length < products.length) {
      candidates = candidates.slice(0, 3);
      if (candidates.length)
        add({
          text: budget
            ? `Here are a few matches within ₹${budget[1]}:`
            : "These might be a good fit:",
          products: candidates,
        });
      else
        add({
          text: "I couldn’t find a match in that budget. Try a different budget or browse all products.",
          link: { to: "/products", label: "Browse products" },
        });
      return;
    }
    if (/hello|hi\b|hey/.test(query)) {
      add({
        text: "Hello! What are you shopping for today? You can ask for a category, a product, or a budget such as ‘electronics under ₹3000’.",
      });
      return;
    }
    if (/find|recommend|suggest|looking for|shopping for/.test(query)) {
      add({
        text: "Of course. What kind of thing are you in the mood for? Pick a collection or tell me your budget.",
        options: ["Electronics", "Fashion", "Home", "Sports", "Books"],
      });
      return;
    }
    add({
      text: "I can help you find products by name, category, or budget, and point you to your cart, wishlist, and orders. Try ‘electronics under ₹3000’.",
      link: { to: "/products", label: "Explore the catalog" },
    });
  };

  const send = async (value = input) => {
    const text = value.trim();
    if (!text || busy) return;
    setInput("");
    setMessages((current) => [
      ...current,
      { id: Date.now(), from: "user", text },
    ]);
    setBusy(true);
    await new Promise((resolve) => setTimeout(resolve, 260));
    try {
      const conversation = [
        ...messages
          .filter((message) => message.text)
          .map((message) => ({
            role: message.from === "user" ? "user" : "assistant",
            content: message.text,
          })),
        { role: "user", content: text },
      ].slice(-12);
      const response = await fetch(apiUrl("/api/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversation }),
      });
      const data = await response.json();
      if (!response.ok || !data.reply) {
        await replyTo(text);
      } else {
        setMessages((current) => [
          ...current,
          { id: Date.now() + Math.random(), from: "bot", text: data.reply },
        ]);
      }
    } catch {
      await replyTo(text);
    }
    setBusy(false);
  };

  return (
    <div className="assistant-root">
      {open && (
        <section
          className="assistant-panel"
          aria-label="Mercart shopping assistant"
        >
          <header className="assistant-header">
            <div className="assistant-avatar">
              <FaRobot />
            </div>
            <div>
              <strong>Mercart Assistant</strong>
              <span>
                <i /> Here to help you shop
              </span>
            </div>
            <button
              className="assistant-close"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
            >
              <FaTimes />
            </button>
          </header>
          <div className="assistant-messages" aria-live="polite">
            {messages.map((message) => (
              <div
                className={`assistant-message ${message.from}`}
                key={message.id}
              >
                {message.text && <p>{message.text}</p>}
                {message.products && (
                  <div className="assistant-product-list">
                    {message.products.map((product) => (
                      <Link
                        to={`/products/${product.id}`}
                        onClick={() => setOpen(false)}
                        key={product.id}
                        className="assistant-product"
                      >
                        <img src={product.image} alt="" />
                        <span>
                          <b>{product.name}</b>
                          <small>{product.category}</small>
                        </span>
                        <strong>{money(product.price)}</strong>
                      </Link>
                    ))}
                  </div>
                )}
                {message.link && (
                  <Link
                    className="assistant-link"
                    to={message.link.to}
                    onClick={() => setOpen(false)}
                  >
                    {message.link.label}
                    <FaArrowRight />
                  </Link>
                )}
                {message.options && (
                  <div className="assistant-prompts">
                    {message.options.map((option) => (
                      <button key={option} onClick={() => send(option)}>
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {messages.length === 1 && (
              <div className="assistant-prompts">
                {quickPrompts.map((prompt) => (
                  <button key={prompt} onClick={() => send(prompt)}>
                    {prompt}
                  </button>
                ))}
              </div>
            )}
            {busy && (
              <div className="assistant-typing">
                <i />
                <i />
                <i />
              </div>
            )}
            <div ref={endRef} />
          </div>
          <form
            className="assistant-composer"
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about products or orders…"
              aria-label="Message the shopping assistant"
            />
            <button
              type="submit"
              disabled={!input.trim() || busy}
              aria-label="Send message"
            >
              <FaPaperPlane />
            </button>
          </form>
        </section>
      )}
      <button
        className={`assistant-launcher ${open ? "is-open" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-label={
          open ? "Close shopping assistant" : "Open shopping assistant"
        }
      >
        {open ? (
          <FaTimes />
        ) : (
          <>
            <FaRobot />
            <span>Ask Mercart</span>
          </>
        )}
      </button>
    </div>
  );
}

export default ShoppingAssistant;
