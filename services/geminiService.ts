import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export async function generateCode(prompt: string, language: string): Promise<string> {
  const fullPrompt = `
    You are an expert code generator.
    Your task is to write a code snippet in ${language} for the following request: "${prompt}".
    RULES:
    1.  Your response MUST contain ONLY the raw code for the snippet.
    2.  Do NOT include any titles, explanations, introductory text, or markdown formatting like \`\`\`${language}...\`\`\` or \`\`\`.
    3.  Provide only the code itself.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
    });
    
    // Clean up any potential markdown backticks that might still slip through
    const rawCode = response.text.trim().replace(/^```(?:\w+)?\n|```$/g, '');
    return rawCode;

  } catch (error) {
    console.error("Error generating code from Gemini API:", error);
    throw new Error("Failed to communicate with the Gemini API.");
  }
}


export async function modifyCode(previousCode: string, language: string, prompt: string): Promise<string> {
  const fullPrompt = `
    You are an expert code modifier.
    Your task is to modify an existing code snippet in ${language} based on the following request: "${prompt}".
    
    This is the original code you must modify:
    ---
    ${previousCode}
    ---

    RULES:
    1.  Your response MUST contain ONLY the complete, raw, modified code for the snippet.
    2.  Do NOT include any titles, explanations, introductory text, or markdown formatting like \`\`\`${language}...\`\`\` or \`\`\`.
    3.  Ensure the entire code is returned, not just the changed parts.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
    });
    
    const rawCode = response.text.trim().replace(/^```(?:\w+)?\n|```$/g, '');
    return rawCode;

  } catch (error) {
    console.error("Error modifying code with Gemini API:", error);
    throw new Error("Failed to communicate with the Gemini API.");
  }
}