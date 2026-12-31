import { useState } from "react";
import { FaArrowRight, FaChevronDown } from "react-icons/fa";
import "./BillPanel.css";

function BillPanel({
  items = [],
  total = 0,
  title = "Your running bill",
  actionLabel,
  onAction,
  disabled = false,
  note = "Cash on Delivery available",
  actionType = "button",
  children,
}) {
  const [expanded, setExpanded] = useState(false);
  const itemCount = items.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0,
  );
  const money = (value) =>
    `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  return (
    <aside
      className={`bill-panel${expanded ? " is-expanded" : ""}`}
      aria-label="Order bill"
    >
      <div className="bill-mobile-top">
        <button
          className="bill-expand"
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
        >
          <span>
            <b>{money(total)}</b>
            <small>
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </small>
          </span>
          <FaChevronDown aria-hidden="true" />
        </button>
      </div>
      <div className="bill-panel-content">
        <div className="bill-heading">
          <div>
            <span className="bill-label">Running bill</span>
            <h2>{title}</h2>
          </div>
          <span className="bill-count">{itemCount}</span>
        </div>
        {items.length ? (
          <div className="bill-items">
            {items.map((item) => (
              <div className="bill-item" key={item.id || item.productId}>
                <div>
                  <b>{item.name}</b>
                  <small>Qty {item.quantity}</small>
                </div>
                <strong>
                  {money(Number(item.price) * Number(item.quantity))}
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="bill-empty">Your bill is ready for the first item.</p>
        )}
        {children}
        <div className="bill-totals">
          <div>
            <span>Items</span>
            <b>{money(total)}</b>
          </div>
          <div>
            <span>Delivery</span>
            <b className="bill-delivery">Free</b>
          </div>
          <div className="bill-grand-total">
            <span>Total</span>
            <strong key={total} className="bill-total-value">
              {money(total)}
            </strong>
          </div>
        </div>
        {actionLabel && (
          <button
            className="bill-action"
            type={actionType}
            onClick={onAction}
            disabled={disabled}
          >
            {actionLabel}
            <FaArrowRight aria-hidden="true" />
          </button>
        )}
        <p className="bill-note">{note}</p>
      </div>
    </aside>
  );
}
export default BillPanel;
