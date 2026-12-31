const Groq = require("groq-sdk");
const db = require("../config/db");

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
    return res
      .status(400)
      .json({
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
    return res
      .status(502)
      .json({
        success: false,
        message:
          "The shopping assistant is having trouble right now. Please try again.",
      });
  }
};

module.exports = { chat };
