import { GoogleGenerativeAI } from "@google/generative-ai";

async function listModels() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  try {
    const result = await genAI.listModels();
    console.log("Available Models:");
    result.models.forEach((m) => console.log(m.name, m.supportedGenerationMethods));
  } catch (e) {
    console.error("Error listing models:", e);
  }
}

listModels();
