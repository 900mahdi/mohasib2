
import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, Product, ForecastData, AIRecommendation } from "../types";

const API_KEY = process.env.API_KEY || "";

export const getAIAnalysis = async (
  transactions: Transaction[],
  products: Product[]
): Promise<{ recommendations: AIRecommendation[], forecast: ForecastData[] }> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  
  const prompt = `
    بناءً على البيانات المالية والمخزون التالية لمتجري:
    المعاملات: ${JSON.stringify(transactions.slice(-20))}
    المخزون: ${JSON.stringify(products)}
    
    قم بتحليل الأداء وتقديم:
    1. 3 توصيات ذكية لتحسين الأرباح أو إدارة المخزون.
    2. توقعات الأرباح للأشهر الثلاثة القادمة (متفائل، واقعي، متشائم).
    
    يجب أن يكون الرد بتنسيق JSON حصراً.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  title: { type: Type.STRING },
                  message: { type: Type.STRING },
                  priority: { type: Type.STRING }
                },
                required: ["type", "title", "message", "priority"]
              }
            },
            forecast: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  month: { type: Type.STRING },
                  optimistic: { type: Type.NUMBER },
                  realistic: { type: Type.NUMBER },
                  pessimistic: { type: Type.NUMBER }
                },
                required: ["month", "optimistic", "realistic", "pessimistic"]
              }
            }
          },
          required: ["recommendations", "forecast"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return { recommendations: [], forecast: [] };
  }
};

export const chatWithAssistant = async (
  userMessage: string,
  history: { role: 'user' | 'model', parts: { text: string }[] }[],
  businessContext: any
) => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  
  const chat = ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction: `أنت مساعد "التاجر الذكي"، خبير مالي وتجاري. ساعد التاجر في فهم بياناته واتخاذ قرارات ذكية. 
      سياق المتجر الحالي: ${JSON.stringify(businessContext)}. 
      كن ودوداً، مختصراً، وعملياً في نصائحك باللغة العربية.`,
    }
  });

  // Since the library might not support direct history passing in some versions, 
  // we simulate a single turn with context if needed, but here we use the chat interface.
  const result = await chat.sendMessage({ message: userMessage });
  return result.text;
};
