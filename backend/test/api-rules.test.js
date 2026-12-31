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
