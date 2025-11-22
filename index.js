import express from "express";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import twilio from "twilio";
import { OpenAI } from "openai";

dotenv.config();

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));

// Twilio client
const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ------------------------------------------------------
// AI Shayari Generator
// ------------------------------------------------------
async function generateShayari(language, type) {
  const prompt = `
Write a fresh, original ${type} in ${language}.
Make it poetic, romantic, emotional and beautiful.
Use 2–4 lines. Avoid robotic tone.
`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
  });

  return response.choices?.[0]?.message?.content?.trim() || "Sorry, could not generate shayari.";
}

// ------------------------------------------------------
// Detect Language & Shayari Type
// ------------------------------------------------------
function detectParams(text) {
  text = text.toLowerCase();

  // language
  let language = "hindi";
  if (text.includes("english")) language = "english";
  if (text.includes("gujarati") || text.includes("guj")) language = "gujarati";

  // type
  let type = "romantic shayari";
  if (text.includes("message")) type = "romantic message";
  if (text.includes("flirty")) type = "flirty shayari";
  if (text.includes("emotional")) type = "emotional shayari";
  if (text.includes("cute")) type = "cute shayari";

  return { language, type };
}

// ------------------------------------------------------
// WhatsApp Webhook
// ------------------------------------------------------
app.post("/whatsapp", async (req, res) => {
  const incoming = req.body.Body;
  const sender = req.body.From;

  if (!incoming) return res.send("OK");

  const { language, type } = detectParams(incoming);

  const output = await generateShayari(language, type);

  await client.messages.create({
    from: process.env.TWILIO_WHATSAPP_NUMBER,
    to: sender,
    body: `💞 *Your ${language} ${type}:*\n\n${output}`,
  });

  res.send("OK");
});

// ------------------------------------------------------
// Start Server
// ------------------------------------------------------
app.listen(process.env.PORT, () =>
  console.log(`WhatsApp Romantic AI Bot running on port ${process.env.PORT}`)
);