import { GoogleGenAI, Type } from "@google/genai";
import { CartoonScenario, VerificationResult } from "../types";

// 1. Scenario Creator LLM
export const generateScenario = async (prompt: string): Promise<CartoonScenario> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const modelId = "gemini-2.5-flash"; // Good for logic and JSON structure
  
  const systemInstruction = `
    You are a professional comic strip writer. 
    Create a 4-panel cartoon scenario based on the user's prompt.
    You must define a consistent art style and a detailed character description that can be used for image generation prompts.
    The character description should be visual (clothes, colors, features).
    The 'panels' array must contain exactly 4 items.
  `;

  const response = await ai.models.generateContent({
    model: modelId,
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          artStyle: { type: Type.STRING, description: "e.g., 'Flat vector art', 'Watercolor', 'Cyberpunk anime'" },
          characterDescription: { type: Type.STRING, description: "Detailed visual description of the main character to ensure consistency." },
          panels: {
            type: Type.ARRAY,
            minItems: 4,
            maxItems: 4,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                description: { type: Type.STRING, description: "Visual description of what happens in this specific panel." }
              },
              required: ["id", "description"]
            }
          }
        },
        required: ["title", "artStyle", "characterDescription", "panels"]
      }
    }
  });

  if (!response.text) {
    throw new Error("No text returned from Scenario Generator");
  }

  return JSON.parse(response.text) as CartoonScenario;
};

// 2. Image Creator LLM
export const generatePanelImage = async (
  panelDesc: string, 
  charDesc: string, 
  artStyle: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const modelId = "gemini-2.5-flash-image"; // Optimized for image generation

  // Simplified, descriptive prompt for better image generation success
  const prompt = `
    Create a cartoon panel image.
    Art Style: ${artStyle}
    Character Details: ${charDesc}
    Action in Panel: ${panelDesc}
    Requirement: High quality, full color, single panel.
  `;

  const response = await ai.models.generateContent({
    model: modelId,
    contents: {
      parts: [{ text: prompt }]
    },
    // Note: responseMimeType is not supported for gemini-2.5-flash-image
  });

  const parts = response.candidates?.[0]?.content?.parts;
  if (!parts) throw new Error("No content parts in image response");

  // Iterate to find the inlineData (image)
  for (const part of parts) {
    if (part.inlineData && part.inlineData.data) {
      return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
  }

  // Check if the model returned text (often a refusal or error explanation)
  const textPart = parts.find(p => p.text);
  if (textPart && textPart.text) {
    throw new Error(`Model returned text instead of image: "${textPart.text.substring(0, 100)}..."`);
  }

  throw new Error("No image data found in generation response");
};

// 3. Verifier LLM
export const verifyCartoon = async (
  imagesBase64: string[],
  scenario: CartoonScenario
): Promise<VerificationResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const modelId = "gemini-2.5-flash"; // Multimodal capable, good for analysis

  // Prepare contents: Text instructions + 4 Images
  const parts: any[] = [];
  
  // Add images
  imagesBase64.forEach((imgData, index) => {
    // Strip header if present to get raw base64
    const base64 = imgData.split(',')[1]; 
    parts.push({
      inlineData: {
        mimeType: "image/png", // Assuming PNG or JPEG, API is usually flexible
        data: base64
      }
    });
  });

  // Add text prompt
  const analysisPrompt = `
    I have provided 4 images representing a 4-panel cartoon.
    
    The intended scenario is:
    Title: ${scenario.title}
    Expected Style: ${scenario.artStyle}
    Character Description: ${scenario.characterDescription}
    Panel 1 Expectation: ${scenario.panels[0].description}
    Panel 2 Expectation: ${scenario.panels[1].description}
    Panel 3 Expectation: ${scenario.panels[2].description}
    Panel 4 Expectation: ${scenario.panels[3].description}

    Your task:
    1. Analyze the consistency of the character across all 4 panels.
    2. specificy if the art style is consistent.
    3. Check if the panels match their descriptions.
    
    Return the result in JSON format.
  `;

  parts.push({ text: analysisPrompt });

  const response = await ai.models.generateContent({
    model: modelId,
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallConsistency: { type: Type.STRING, enum: ["PASS", "FAIL", "WARN"] },
          score: { type: Type.INTEGER, description: "0 to 100 consistency score" },
          analysis: { type: Type.STRING, description: "General summary of the verification." },
          panelFeedback: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                panelId: { type: Type.INTEGER },
                consistent: { type: Type.BOOLEAN },
                comment: { type: Type.STRING }
              }
            }
          }
        },
        required: ["overallConsistency", "score", "analysis", "panelFeedback"]
      }
    }
  });

  if (!response.text) {
    throw new Error("No verification text returned");
  }

  return JSON.parse(response.text) as VerificationResult;
};