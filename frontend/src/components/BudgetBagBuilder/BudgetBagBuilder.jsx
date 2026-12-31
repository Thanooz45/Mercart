import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowRight, FaExchangeAlt, FaTrashAlt } from "react-icons/fa";
import BillPanel from "../BillPanel/BillPanel";
import { notifyCartUpdated } from "../Navbar/Navbar";
import { apiUrl } from "../../api";
import "./BudgetBagBuilder.css";

const storageKey = "mercart:budget-bag";
const examples = [
  "A simple desk setup",
  "Books for a quiet weekend",
  "Home workout basics",
];
async function readResponse(response, fallbackMessage) {
  try {
    return await response.json();
  } catch {
    return { message: fallbackMessage };
  }
}
function readSavedBag() {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey) || "null");
  } catch {
    return null;
  }
}

function BudgetBagBuilder() {
  const navigate = useNavigate();
  const [goal, setGoal] = useState("");
  const [budget, setBudget] = useState("");
  const [products, setProducts] = useState([]);
  const [result, setResult] = useState(readSavedBag);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    fetch(apiUrl("/api/products"))
      .then(async (response) => {
        if (!response.ok)
          throw new Error("Products are temporarily unavailable.");
        setProducts(await response.json());
      })
      .catch(() =>
        setError("The catalog could not load. You can still browse the shop."),
      );
  }, []);

  const saveResult = (value) => {
    setResult(value);
    sessionStorage.setItem(storageKey, JSON.stringify(value));
  };
  const build = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const response = await fetch(apiUrl("/api/chat/budget"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal, budget: Number(budget) }),
      });
      const data = await readResponse(
        response,
        "The server returned an unreadable response. Please try again.",
      );
      if (!response.ok)
        throw new Error(data.message || "Could not build that bag.");
      saveResult(data);
      if (!data.items.length) setNotice(data.message);
      else
        setNotice(
          data.source === "rule-based"
            ? "A catalog-based bag is ready. Check each item and total."
            : "Your bag is ready. Check each item and total.",
        );
    } catch (buildError) {
      setError(
        buildError.message ||
          "The bag builder is unavailable. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const updateBill = async (items) => {
    if (!items.length) {
      sessionStorage.removeItem(storageKey);
      setResult(null);
      setNotice("Your bag is empty. Build another bag whenever you’re ready.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const response = await fetch(apiUrl("/api/chat/budget/quote"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ budget: result.budget, items }),
      });
      const data = await readResponse(
        response,
        "The server returned an unreadable response. Please try again.",
      );
      if (!response.ok)
        throw new Error(data.message || "That change does not fit the budget.");
      saveResult(data);
      setNotice("Bill updated with current catalog prices.");
    } catch (updateError) {
      setError(updateError.message || "Could not update the bill.");
    } finally {
      setLoading(false);
    }
  };

  const swapProduct = (index, productId) => {
    const items = result.items.map((item, itemIndex) =>
      itemIndex === index
        ? { productId, quantity: item.quantity, reason: "Swapped by you" }
        : {
            productId: item.productId,
            quantity: item.quantity,
            reason: item.reason,
          },
    );
    updateBill(items);
  };
  const changeQuantity = (index, quantity) => {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return;
    updateBill(
      result.items.map((item, itemIndex) => ({
        productId: item.productId,
        quantity: itemIndex === index ? quantity : item.quantity,
        reason: item.reason,
      })),
    );
  };
  const removeItem = (index) =>
    updateBill(
      result.items
        .filter((_, itemIndex) => itemIndex !== index)
        .map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          reason: item.reason,
        })),
    );

  const addBag = async () => {
    if (!result?.items?.length) return;
    const user = localStorage.getItem("user");
    if (!user) {
      sessionStorage.setItem(storageKey, JSON.stringify(result));
      navigate("/login", { state: { returnTo: "home" } });
      return;
    }
    setAdding(true);
    setError("");
    try {
      const response = await fetch(apiUrl("/api/cart/bulk"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: result.items.map(({ productId, quantity }) => ({
            productId,
            quantity,
          })),
        }),
      });
      const data = await readResponse(
        response,
        "The server returned an unreadable response. Please try again.",
      );
      if (response.status === 401) {
        sessionStorage.setItem(storageKey, JSON.stringify(result));
        navigate("/login", { state: { returnTo: "home" } });
        return;
      }
      if (!response.ok)
        throw new Error(data.message || "Could not add the bag to your cart.");
      sessionStorage.removeItem(storageKey);
      notifyCartUpdated();
      navigate("/cart", { state: { message: data.message } });
    } catch (addError) {
      setError(addError.message || "Could not add the bag to your cart.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <section className="budget-builder" aria-labelledby="budget-builder-title">
      <div className="budget-builder-intro">
        <div className="budget-builder-form-wrap">
          <span className="budget-builder-label">Plan a bag</span>
          <h2 id="budget-builder-title">
            What are you shopping for, and what’s your budget?
          </h2>
          <p>
            We’ll make a bill from the current catalog. You can change it before
            anything goes in your cart.
          </p>
          <form className="budget-builder-form" onSubmit={build}>
            <label htmlFor="shopping-goal">What do you need?</label>
            <input
              id="shopping-goal"
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
              maxLength={280}
              placeholder="e.g. a few things for my desk"
              required
            />
            <label htmlFor="shopping-budget">Budget in rupees</label>
            <div className="budget-input-wrap">
              <span aria-hidden="true">₹</span>
              <input
                id="shopping-budget"
                type="number"
                min="1"
                max="1000000"
                step="0.01"
                inputMode="decimal"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                placeholder="3000"
                required
              />
            </div>
            <button type="submit" disabled={loading || !goal.trim() || !budget}>
              {loading ? "Putting the bill together…" : "Build my bag"}
              <FaArrowRight aria-hidden="true" />
            </button>
          </form>
          <div className="budget-examples" aria-label="Shopping ideas">
            <span>Try</span>
            {examples.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setGoal(example)}
              >
                {example}
              </button>
            ))}
          </div>
          {error && (
            <p className="budget-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="budget-notice" role="status">
              {notice}
            </p>
          )}
        </div>
        {result?.items?.length > 0 && (
          <div
            className="budget-bag-editor"
            aria-label="Edit suggested products"
          >
            <h3>Adjust this bag</h3>
            {result.items.map((item, index) => (
              <div className="budget-edit-row" key={item.productId}>
                <div className="budget-edit-item">
                  <b>{item.name}</b>
                  <small>{item.reason}</small>
                </div>
                <label className="budget-quantity">
                  Qty{" "}
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={item.quantity}
                    aria-label={`Quantity for ${item.name}`}
                    onChange={(event) =>
                      changeQuantity(index, Number(event.target.value))
                    }
                  />
                </label>
                <label className="budget-swap">
                  <span className="sr-only">Replace {item.name}</span>
                  <FaExchangeAlt aria-hidden="true" />
                  <select
                    value={item.productId}
                    onChange={(event) => swapProduct(index, event.target.value)}
                    aria-label={`Swap ${item.name}`}
                  >
                    <option value={item.productId}>Keep this item</option>
                    {products
                      .filter(
                        (product) =>
                          String(product.id) !== String(item.productId),
                      )
                      .map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} · ₹
                          {Number(product.price).toLocaleString("en-IN")}
                        </option>
                      ))}
                  </select>
                </label>
                <button
                  className="budget-remove"
                  type="button"
                  onClick={() => removeItem(index)}
                  aria-label={`Remove ${item.name}`}
                >
                  <FaTrashAlt />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      {result?.items?.length > 0 && (
        <BillPanel
          items={result.items.map((item) => ({ ...item, id: item.productId }))}
          total={result.total}
          title="Your budget bag"
          actionLabel={
            adding
              ? "Adding your bag…"
              : localStorage.getItem("user")
                ? "Add this bag to my cart"
                : "Sign in to add this bag"
          }
          onAction={addBag}
          disabled={loading || adding}
          note={`Budget ${`₹${Number(result.budget).toLocaleString("en-IN")}`} · Cash on Delivery`}
        />
      )}
    </section>
  );
}

export default BudgetBagBuilder;
