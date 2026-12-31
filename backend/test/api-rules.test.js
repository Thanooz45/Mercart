const assert = require("node:assert/strict");
const test = require("node:test");
const express = require("express");
const request = require("supertest");
const dbPath = require.resolve("../src/config/db");
const db = { query: async () => ({ rows: [] }) };
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: db,
};
const {
  validateRegistration,
  validateProfile,
  isPositiveIntegerId,
  isValidQuantity,
} = require("../src/validation");
const { authLimiter, chatLimiter } = require("../src/middleware/rateLimiters");
const { login } = require("../src/controllers/authController");
const { addManyToCart } = require("../src/controllers/cartController");
const {
  parseBudgetCents,
  validateProposedItems,
  buildRuleBasedBag,
  validateCartItems,
} = require("../src/budgetBag");

const validUser = {
  name: "Mercart User",
  email: "person@example.com",
  password: "SecurePass1!",
};

test("registration and profile share identity and password validation", () => {
  assert.equal(validateRegistration(validUser), null);
  assert.equal(validateProfile({ ...validUser, password: "" }), null);
  assert.equal(
    validateRegistration({ ...validUser, password: "weak" }),
    "Password must be at least 8 characters long",
  );
  assert.equal(
    validateProfile({ ...validUser, name: "Al" }),
    "Name must be at least 3 characters long",
  );
  assert.equal(
    validateProfile({ ...validUser, email: "bad" }),
    "Invalid email format",
  );
  assert.equal(
    validateProfile({ ...validUser, password: "weak" }),
    "Password must be at least 8 characters long",
  );
});

test("product and cart identifiers and quantities reject malformed values", () => {
  for (const value of [1, "1", "9223372036854775807"])
    assert.equal(isPositiveIntegerId(value), true);
  for (const value of [0, -1, 1.5, "1x", "9223372036854775808", null])
    assert.equal(isPositiveIntegerId(value), false);
  for (const value of [1, 99]) assert.equal(isValidQuantity(value), true);
  for (const value of [0, 100, 1.5, "2", null])
    assert.equal(isValidQuantity(value), false);
});

test("login uses the same generic error for missing and unknown credentials", async () => {
  const originalQuery = db.query;
  db.query = async () => ({ rows: [] });
  const invoke = async (body) => {
    const result = { statusCode: 200, body: null };
    const res = {
      status(code) {
        result.statusCode = code;
        return this;
      },
      json(bodyValue) {
        result.body = bodyValue;
        return this;
      },
    };
    await login({ body }, res);
    return result;
  };
  try {
    const missing = await invoke({ email: "", password: "" });
    const unknown = await invoke({
      email: "nobody@example.com",
      password: "anything",
    });
    assert.equal(missing.statusCode, 401);
    assert.deepEqual(missing.body, unknown.body);
    assert.equal(missing.body.message, "Invalid email or password");
  } finally {
    db.query = originalQuery;
  }
});

test("login and registration share an authentication rate limit", async () => {
  const app = express();
  app.use(express.json());
  app.post("/login", authLimiter, (_req, res) => res.sendStatus(200));
  app.post("/register", authLimiter, (_req, res) => res.sendStatus(201));
  for (let index = 0; index < 10; index += 1) {
    const response = await request(app).post(
      index % 2 ? "/register" : "/login",
    );
    assert.notEqual(response.status, 429);
  }
  const limited = await request(app).post("/login");
  assert.equal(limited.status, 429);
});

test("chat has an independent rate limit", async () => {
  const app = express();
  app.use(express.json());
  app.post("/chat", chatLimiter, (_req, res) => res.sendStatus(200));
  for (let index = 0; index < 20; index += 1) {
    const response = await request(app).post("/chat");
    assert.notEqual(response.status, 429);
  }
  const limited = await request(app).post("/chat");
  assert.equal(limited.status, 429);
});

test("budget bag validation uses catalog prices and enforces the requested budget", () => {
  const catalog = [
    {
      id: "1",
      name: "Desk organiser",
      category: "Home",
      price: "499.00",
      description: "A tray for desk supplies.",
    },
    {
      id: "2",
      name: "Pocket notebook",
      category: "Books",
      price: "299.00",
      description: "A small notebook.",
    },
  ];
  assert.equal(parseBudgetCents("1000.50"), 100050);
  assert.equal(parseBudgetCents("1.001"), null);
  assert.equal(parseBudgetCents("0"), null);
  assert.deepEqual(
    validateProposedItems(
      [{ productId: 1, quantity: 2, reason: "Useful desk storage." }],
      catalog,
      100000,
    ).totalCents,
    99800,
  );
  assert.equal(
    validateProposedItems(
      [{ productId: 1, quantity: 3, reason: "Useful desk storage." }],
      catalog,
      100000,
    ),
    null,
  );
  assert.equal(
    validateProposedItems(
      [{ productId: 99, quantity: 1, reason: "Useful." }],
      catalog,
      100000,
    ),
    null,
  );
  assert.equal(
    validateProposedItems(
      [{ productId: 1, quantity: 1, reason: "Useful.", price: 1 }],
      catalog,
      100000,
    ),
    null,
  );
  assert.equal(
    validateProposedItems(
      [
        { productId: 1, quantity: 1, reason: "Useful." },
        { productId: 1, quantity: 1, reason: "Also useful." },
      ],
      catalog,
      100000,
    ),
    null,
  );
});

test("rule-based bag and bulk cart validation return only catalog products", () => {
  const catalog = [
    {
      id: "1",
      name: "Desk organiser",
      category: "Home",
      price: "499.00",
      description: "A tray for desk supplies.",
    },
    {
      id: "2",
      name: "Pocket notebook",
      category: "Books",
      price: "299.00",
      description: "A small notebook.",
    },
  ];
  const fallback = buildRuleBasedBag("desk supplies", catalog, 100000);
  assert.ok(fallback);
  assert.ok(
    fallback.items.every((item) =>
      catalog.some((product) => product.id === item.productId),
    ),
  );
  assert.deepEqual(
    validateCartItems([{ productId: 1, quantity: 2 }], catalog),
    [{ productId: 1, quantity: 2 }],
  );
  assert.equal(
    validateCartItems(
      [
        { productId: 1, quantity: 2 },
        { productId: 1, quantity: 1 },
      ],
      catalog,
    ),
    null,
  );
  assert.equal(
    validateCartItems([{ productId: 1, quantity: 100 }], catalog),
    null,
  );
  assert.equal(
    validateCartItems([{ productId: 999, quantity: 1 }], catalog),
    null,
  );
});

function responseRecorder() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
  };
}

test("bulk cart add commits a valid bag atomically", async () => {
  const queries = [];
  let released = false;
  db.connect = async () => ({
    async query(sql) {
      queries.push(sql.trim().split(/\s+/).slice(0, 2).join(" "));
      if (sql.includes("SELECT id FROM products"))
        return { rows: [{ id: "1" }, { id: "2" }] };
      return { rowCount: 1 };
    },
    release() {
      released = true;
    },
  });
  const response = responseRecorder();
  await addManyToCart(
    {
      user: { id: 8 },
      body: {
        items: [
          { productId: 1, quantity: 1 },
          { productId: "2", quantity: 3 },
        ],
      },
    },
    response,
  );
  assert.equal(response.statusCode, 201);
  assert.ok(queries.includes("COMMIT"));
  assert.equal(released, true);
});

test("bulk cart add rolls back the full bag when an existing quantity would exceed 99", async () => {
  const queries = [];
  let insertCount = 0;
  db.connect = async () => ({
    async query(sql) {
      queries.push(sql.trim().split(/\s+/).slice(0, 2).join(" "));
      if (sql.includes("SELECT id FROM products"))
        return { rows: [{ id: "1" }, { id: "2" }] };
      if (sql.includes("INSERT INTO cart")) {
        insertCount += 1;
        return { rowCount: insertCount === 1 ? 1 : 0 };
      }
      return { rowCount: 0 };
    },
    release() {},
  });
  const response = responseRecorder();
  await addManyToCart(
    {
      user: { id: 8 },
      body: {
        items: [
          { productId: 1, quantity: 1 },
          { productId: 2, quantity: 99 },
        ],
      },
    },
    response,
  );
  assert.equal(response.statusCode, 409);
  assert.ok(queries.includes("ROLLBACK"));
  assert.ok(!queries.includes("COMMIT"));
});

test("bulk cart add rejects client-supplied prices before opening a transaction", async () => {
  db.connect = async () => {
    throw new Error("should not connect");
  };
  const response = responseRecorder();
  await addManyToCart(
    {
      user: { id: 8 },
      body: { items: [{ productId: 1, quantity: 1, price: 0.01 }] },
    },
    response,
  );
  assert.equal(response.statusCode, 400);
});

test("admin authorization checks the current database role", async () => {
  const adminMiddleware = require("../src/middleware/adminMiddleware");
  const originalQuery = db.query;
  const invoke = async (role) => {
    db.query = async () => ({ rows: role ? [{ role }] : [] });
    let nextCalled = false;
    const res = responseRecorder();
    await adminMiddleware({ user: { id: 7 } }, res, () => {
      nextCalled = true;
    });
    return { res, nextCalled };
  };
  try {
    const customer = await invoke("customer");
    assert.equal(customer.res.statusCode, 403);
    assert.equal(customer.nextCalled, false);
    const admin = await invoke("admin");
    assert.equal(admin.nextCalled, true);
  } finally {
    db.query = originalQuery;
  }
});

test("review submission requires valid ratings and comments before database access", async () => {
  const { createReview } = require("../src/controllers/reviewController");
  const originalQuery = db.query;
  let queried = false;
  db.query = async () => {
    queried = true;
    return { rows: [], rowCount: 0 };
  };
  try {
    const invalidRating = responseRecorder();
    await createReview(
      {
        params: { productId: "3" },
        body: { rating: 6, comment: "Long enough" },
        user: { id: 2 },
      },
      invalidRating,
    );
    assert.equal(invalidRating.statusCode, 400);
    const invalidComment = responseRecorder();
    await createReview(
      {
        params: { productId: "3" },
        body: { rating: 5, comment: "no" },
        user: { id: 2 },
      },
      invalidComment,
    );
    assert.equal(invalidComment.statusCode, 400);
    assert.equal(queried, false);
  } finally {
    db.query = originalQuery;
  }
});

test("shared wishlist response exposes only public product fields", async () => {
  const {
    getSharedWishlist,
  } = require("../src/controllers/wishlistController");
  const originalQuery = db.query;
  let calls = 0;
  db.query = async () => {
    calls += 1;
    if (calls === 1) return { rows: [{ id: 9 }], rowCount: 1 };
    return {
      rows: [
        {
          productId: 4,
          name: "Notebook",
          price: "250.00",
          image: "https://example.test/item.jpg",
          category: "Books",
        },
      ],
    };
  };
  try {
    const res = responseRecorder();
    res.set = () => res;
    await getSharedWishlist({ params: { token: "a".repeat(43) } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(Object.hasOwn(res.body.items[0], "userId"), false);
    assert.equal(Object.hasOwn(res.body.items[0], "email"), false);
  } finally {
    db.query = originalQuery;
  }
});
