const { isPositiveIntegerId, isValidQuantity } = require("./validation");

function parseBudgetCents(value) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    String(value).trim() === ""
  )
    return null;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 1 || amount > 1_000_000) return null;
  const cents = Math.round(amount * 100);
  if (Math.abs(amount * 100 - cents) > 0.00001) return null;
  return cents;
}

function validateProposedItems(items, catalog, budgetCents) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 12)
    return null;
  const catalogById = new Map(
    catalog.map((product) => [String(product.id), product]),
  );
  const seen = new Set();
  const pricedItems = [];
  let totalCents = 0;

  for (const item of items) {
    if (
      !item ||
      Object.keys(item).some(
        (key) => !["productId", "quantity", "reason"].includes(key),
      )
    )
      return null;
    if (!isPositiveIntegerId(item.productId) || !isValidQuantity(item.quantity))
      return null;
    const id = String(item.productId);
    if (seen.has(id)) return null;
    seen.add(id);
    const product = catalogById.get(id);
    const reason = typeof item.reason === "string" ? item.reason.trim() : "";
    if (!product || !reason || reason.length > 160) return null;
    const priceCents = Math.round(Number(product.price) * 100);
    totalCents += priceCents * item.quantity;
    pricedItems.push({
      productId: product.id,
      name: product.name,
      category: product.category,
      image: product.image,
      price: (priceCents / 100).toFixed(2),
      quantity: item.quantity,
      reason,
    });
  }

  if (!Number.isSafeInteger(totalCents) || totalCents > budgetCents)
    return null;
  return { items: pricedItems, totalCents };
}

function buildRuleBasedBag(goal, catalog, budgetCents) {
  const stopWords = new Set([
    "what",
    "shopping",
    "looking",
    "find",
    "need",
    "want",
    "with",
    "for",
    "under",
    "budget",
    "some",
    "good",
    "please",
    "and",
    "the",
    "that",
    "this",
    "from",
    "into",
    "about",
  ]);
  const words = String(goal)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2 && !stopWords.has(word));
  const matches = catalog
    .map((product) => {
      const searchable =
        `${product.name} ${product.category} ${product.description || ""}`.toLowerCase();
      return {
        product,
        score: words.reduce(
          (count, word) => count + (searchable.includes(word) ? 1 : 0),
          0,
        ),
      };
    })
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || Number(a.product.price) - Number(b.product.price),
    );

  let totalCents = 0;
  const items = [];
  for (const { product } of matches) {
    const priceCents = Math.round(Number(product.price) * 100);
    if (priceCents + totalCents > budgetCents) continue;
    items.push({
      productId: product.id,
      quantity: 1,
      reason: "Matches your shopping request",
    });
    totalCents += priceCents;
    if (items.length === 5) break;
  }
  return validateProposedItems(items, catalog, budgetCents);
}

function validateCartItems(items, catalog) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 40)
    return null;
  const ids = new Set();
  const catalogIds = new Set(catalog.map((product) => String(product.id)));
  for (const item of items) {
    if (
      !item ||
      Object.keys(item).some((key) => !["productId", "quantity"].includes(key))
    )
      return null;
    if (!isPositiveIntegerId(item.productId) || !isValidQuantity(item.quantity))
      return null;
    const id = String(item.productId);
    if (ids.has(id) || !catalogIds.has(id)) return null;
    ids.add(id);
  }
  return [...items];
}

module.exports = {
  parseBudgetCents,
  validateProposedItems,
  buildRuleBasedBag,
  validateCartItems,
};
