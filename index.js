import express from "express";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import twilio from "twilio";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));

// ------------------------------------------------------
// Twilio Client
// ------------------------------------------------------
const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// ------------------------------------------------------
// Gemini Client
// ------------------------------------------------------
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-pro" });

// ------------------------------------------------------
// AI Shayari Generator (Gemini)
// ------------------------------------------------------
async function generateShayari(language, type) {
  const prompt = `
Write a fresh, original ${type} in ${language}.
Make it poetic, romantic, emotional and beautiful.
Use 2–4 lines. Avoid robotic tone.
`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response.text();
    return response?.trim() || "Sorry, could not generate shayari.";
  } catch (err) {
    console.error("Gemini Error:", err);
    return "Error generating shayari.";
  }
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