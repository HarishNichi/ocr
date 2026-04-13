"use server";

import { ai, modelName } from "@/lib/gemini";

export async function performOCR(formData) {
  const file = formData.get("image");
  if (!file) {
    return { error: "No image uploaded" };
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Image = buffer.toString("base64");

    const prompt = `
      Extract the following information from this ID card image:
      1. Name
      2. Address
      3. Gender
      4. Date of Birth (DOB)

      Return the data strictly in JSON format with the following keys:
      {
        "name": "string",
        "address": "string",
        "gender": "string",
        "dob": "string"
      }
      If a field is not found, use "Not Found".
    `;

    console.log("Starting OCR with model:", modelName);
    const response = await ai.models.generateContent({
      model: modelName,
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: base64Image,
                mimeType: file.type,
              },
            },
          ],
        },
      ],
    });

    console.log("Gemini Response received");
    const text = response.text;
    console.log("Extracted text:", text);
    
    // Parse the JSON from the response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const jsonData = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(text);

    return { data: jsonData };
  } catch (error) {
    console.error("OCR Error Details:", error);
    return { error: "Failed to process image: " + error.message };
  }
}
