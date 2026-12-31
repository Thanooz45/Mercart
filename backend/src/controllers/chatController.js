const Groq = require("groq-sdk");
const db = require("../config/db");
const {
  parseBudgetCents,
  validateProposedItems,
  buildRuleBasedBag,
} = require("../budgetBag");

let groqClient;
const getGroqClient = () => {
  if (!process.env.GROQ_API_KEY) return null;
  if (!groqClient) groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  return groqClient;
};

const chat = async (req, res) => {
  const client = getGroqClient();
  if (!client) {
    return res.status(503).json({
      success: false,
      code: "GROQ_NOT_CONFIGURED",
      message:
        "The AI assistant is waiting for GROQ_API_KEY. Product browsing is still available.",
    });
  }

  const input = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const messages = input
    .filter(
      (message) =>
        ["user", "assistant"].includes(message?.role) &&
        typeof message?.content === "string",
    )
    .slice(-12)
    .map((message) => ({
      role: message.role,
      content: message.content.trim().slice(0, 1600),
    }))
    .filter((message) => message.content);

  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({
      success: false,
      message: "Send a message to start the conversation.",
    });
  }

  try {
    const { rows } = await db.query(
      "SELECT name, category, price, description FROM products ORDER BY category, name",
    );
    const catalog = rows.map(({ name, category, price, description }) => ({
      name,
      category,
      price: Number(price),
      description,
    }));
    const systemMessage = `You are Mercart's friendly shopping assistant. Answer in concise, natural language and help people find useful products from the live catalog below. Recommend only products in this catalog and use the listed prices. You may explain catalog details and guide users to the Shop, Bag, Saved items, My orders, or account pages, but never claim you performed an action. Mercart currently offers free delivery and Cash on Delivery only. Return/refund terms are not configured. Do not claim live carrier tracking or inventory counts. For order-specific or account-specific information, direct the shopper to sign in and open My orders or their account; do not ask for passwords, card numbers, or other secrets. If asked something outside shopping, briefly steer back to Mercart.\n\nLive catalog JSON:\n${JSON.stringify(catalog)}`;
    const completion = await client.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
      messages: [{ role: "system", content: systemMessage }, ...messages],
      temperature: 0.35,
      max_completion_tokens: 350,
    });
    const reply = completion.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error("Groq returned an empty response");
    return res.json({ success: true, reply });
  } catch (error) {
    console.error("Groq chat request failed:", error.message);
    return res.status(502).json({
      success: false,
      message:
        "The shopping assistant is having trouble right now. Please try again.",
    });
  }
};

const getCatalog = async () => {
  const { rows } = await db.query(
    "SELECT id, name, category, price, image, description FROM products ORDER BY category, name",
  );
  return rows;
};

const toBudgetResponse = (bag, budgetCents, source) => ({
  success: true,
  items: bag?.items || [],
  total: Number(((bag?.totalCents || 0) / 100).toFixed(2)),
  budget: Number((budgetCents / 100).toFixed(2)),
  source,
  message: bag
    ? "Your bill is ready."
    : "No catalog products matched that request within this budget. Try another description or budget.",
});

const buildBudgetBag = async (req, res) => {
  const goal = typeof req.body?.goal === "string" ? req.body.goal.trim() : "";
  const budgetCents = parseBudgetCents(req.body?.budget);
  if (goal.length < 3 || goal.length > 280 || budgetCents === null) {
    return res
      .status(400)
      .json({
        success: false,
        message:
          "Enter what you need and a budget from ₹1 to ₹10,00,000 (up to two decimal places).",
      });
  }

  try {
    const catalog = await getCatalog();
    let bag = null;
    let source = "groq";
    const client = getGroqClient();
    if (client && catalog.length) {
      try {
        const catalogForModel = catalog.map(
          ({ id, name, category, price, description }) => ({
            productId: Number(id),
            name,
            category,
            price: Number(price),
            description,
          }),
        );
        const completion = await client.chat.completions.create({
          model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
          messages: [
            {
              role: "system",
              content:
                'Create a useful shopping bag using only the supplied catalog and the shopper request. Return a JSON object only, with exactly this shape: {"items":[{"productId":1,"quantity":1,"reason":"short reason"}]}. Each reason must be one short sentence grounded only in the product name, category, or description. Do not claim ratings, stock, discounts, delivery dates, or product facts not in the catalog. Use only catalog product IDs, quantities from 1 to 99, unique products, and no more than 12 products. Keep the full total at or below the requested budget using the listed prices. If no product fits, return {"items":[]}.',
            },
            {
              role: "user",
              content: JSON.stringify({
                request: goal,
                budgetRupees: budgetCents / 100,
                catalog: catalogForModel,
              }),
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.2,
          max_completion_tokens: 1200,
        });
        const content = completion.choices?.[0]?.message?.content;
        const parsed = JSON.parse(content || "{}");
        bag = validateProposedItems(parsed.items, catalog, budgetCents);
        if (!bag) throw new Error("Groq bag failed server validation");
      } catch (error) {
        console.error(
          "Groq bag request failed; using catalog matching:",
          error.message,
        );
        bag = null;
      }
    }
    if (!bag) {
      source = "rule-based";
      bag = buildRuleBasedBag(goal, catalog, budgetCents);
    }
    return res.json(toBudgetResponse(bag, budgetCents, source));
  } catch (error) {
    console.error("Budget bag failed:", error.message);
    return res
      .status(500)
      .json({
        success: false,
        message: "Could not prepare a bag right now. Please try again.",
      });
  }
};

const quoteBudgetBag = async (req, res) => {
  const budgetCents = parseBudgetCents(req.body?.budget);
  if (budgetCents === null || !Array.isArray(req.body?.items)) {
    return res
      .status(400)
      .json({
        success: false,
        message: "A valid budget and product list are required.",
      });
  }
  try {
    const catalog = await getCatalog();
    const bag = validateProposedItems(req.body.items, catalog, budgetCents);
    if (!bag)
      return res
        .status(422)
        .json({
          success: false,
          message:
            "That bill is invalid or over budget. Change the items and try again.",
        });
    return res.json(toBudgetResponse(bag, budgetCents, "edited"));
  } catch (error) {
    console.error("Budget quote failed:", error.message);
    return res
      .status(500)
      .json({
        success: false,
        message: "Could not update that bill right now.",
      });
  }
};

module.exports = { chat, buildBudgetBag, quoteBudgetBag };
