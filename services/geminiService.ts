import { GoogleGenAI, Type } from "@google/genai";
import { CartoonScenario, VerificationResult } from "../types";

// 1. Scenario Creator LLM
export const generateScenario = async (prompt: string): Promise<CartoonScenario> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const modelId = "gemini-2.5-flash"; 
  
  const systemInstruction = `
    당신은 전문 웹툰 작가입니다.
    사용자의 요청에 따라 4컷 만화 시나리오를 작성하세요.
    
    [중요: 일관성 유지 전략]
    'characterDescription'을 작성할 때 추상적인 표현을 피하고, 시각적으로 명확한 키워드들을 나열하세요.
    예: "검은색 후드티를 입고, 파란 눈을 가졌으며, 빨간 야구모자를 쓴 남자 소년" 처럼 색상과 아이템을 구체적으로 명시해야 합니다.
    이 설명은 이미지 생성 AI가 4컷 내내 동일한 캐릭터를 그리기 위한 '고정값'으로 사용됩니다.

    모든 출력은 '한국어'로 작성되어야 합니다.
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
          artStyle: { type: Type.STRING, description: "예: '심플한 라인 드로잉', '지브리 스타일', '미국 카툰 스타일'" },
          characterDescription: { type: Type.STRING, description: "캐릭터의 외모, 옷차림, 색상 등을 아주 구체적으로 묘사 (일관성 유지용)." },
          panels: {
            type: Type.ARRAY,
            minItems: 4,
            maxItems: 4,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                description: { type: Type.STRING, description: "해당 컷에서 일어나는 구체적인 행동과 상황 묘사." }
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
  const modelId = "gemini-2.5-flash-image"; 

  // Prompt Engineering for Consistency:
  // We place the character description FIRST and explicitly label it to force attention to visual details.
  const prompt = `
    Draw a 4-panel cartoon style image (single panel).
    
    [VISUAL CONSTANTS - MUST MAINTAIN]
    Art Style: ${artStyle}
    Character Design: ${charDesc} (Keep exactly these colors and features)
    
    [CURRENT SCENE]
    Action: ${panelDesc}
    
    High quality, distinct lines, full color.
  `;

  const response = await ai.models.generateContent({
    model: modelId,
    contents: {
      parts: [{ text: prompt }]
    },
  });

  const parts = response.candidates?.[0]?.content?.parts;
  if (!parts) throw new Error("No content parts in image response");

  // Iterate to find the inlineData (image)
  for (const part of parts) {
    if (part.inlineData && part.inlineData.data) {
      return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
  }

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
  const modelId = "gemini-2.5-flash"; 

  const parts: any[] = [];
  
  imagesBase64.forEach((imgData, index) => {
    const base64 = imgData.split(',')[1]; 
    parts.push({
      inlineData: {
        mimeType: "image/png", 
        data: base64
      }
    });
  });

  // Verification Prompt in Korean
  const analysisPrompt = `
    4컷 만화의 이미지 4장을 제공했습니다.
    
    [원래 시나리오]
    제목: ${scenario.title}
    기대 화풍: ${scenario.artStyle}
    캐릭터 설정: ${scenario.characterDescription}
    1컷 내용: ${scenario.panels[0].description}
    2컷 내용: ${scenario.panels[1].description}
    3컷 내용: ${scenario.panels[2].description}
    4컷 내용: ${scenario.panels[3].description}

    [당신의 임무]
    1. 4장의 그림에서 캐릭터의 외모(옷 색깔, 머리 모양 등)가 일관되게 유지되고 있는지 분석하세요.
    2. 그림체가 일관적인지 확인하세요.
    3. 각 컷이 시나리오 내용을 잘 반영했는지 확인하세요.
    
    결과는 JSON 포맷으로 반환해주세요. 한국어로 작성하세요.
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
          score: { type: Type.INTEGER, description: "0~100점 사이의 일관성 점수" },
          analysis: { type: Type.STRING, description: "전반적인 검증 요약 (한국어)" },
          panelFeedback: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                panelId: { type: Type.INTEGER },
                consistent: { type: Type.BOOLEAN, description: "이 컷이 일관성이 있고 내용이 맞는가?" },
                comment: { type: Type.STRING, description: "구체적인 피드백 (한국어)" }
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

// 4. Corrector LLM (Agent 4)
export const regeneratePanelImage = async (
  panelDesc: string,
  charDesc: string,
  artStyle: string,
  feedback: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const modelId = "gemini-2.5-flash-image"; 

  // Correction Prompt also restructured for consistency
  const prompt = `
    Regenerate this cartoon panel to fix specific issues provided in feedback.
    
    [VISUAL CONSTANTS - MUST MAINTAIN]
    Art Style: ${artStyle}
    Character Design: ${charDesc} (Ensure these details are exact)
    
    [SCENE & CORRECTION]
    Action: ${panelDesc}
    FEEDBACK TO FIX: ${feedback} (This is the most important instruction)
    
    High quality, full color.
  `;

  const response = await ai.models.generateContent({
    model: modelId,
    contents: {
      parts: [{ text: prompt }]
    },
  });

  const parts = response.candidates?.[0]?.content?.parts;
  if (!parts) throw new Error("No content parts in image response");

  for (const part of parts) {
    if (part.inlineData && part.inlineData.data) {
      return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
  }

  const textPart = parts.find(p => p.text);
  if (textPart && textPart.text) {
    throw new Error(`Model returned text instead of image during correction: "${textPart.text.substring(0, 100)}..."`);
  }

  throw new Error("No image data found in correction response");
};