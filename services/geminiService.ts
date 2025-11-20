import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const getDietAdvice = async (userQuery: string, context: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `User Context: ${context}\n\nUser Query: ${userQuery}`,
      config: {
        systemInstruction: "你是一个专业、支持性强且友好的减脂和间歇性禁食（如16:8, 18:6）教练。请用中文回答。保持回答简洁（150字以内），充满鼓励，并基于科学依据。适当使用emoji来保持友好。",
      }
    });
    return response.text || "连接饮食知识库时出现问题，请稍后再试。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "抱歉，我现在无法处理您的请求。";
  }
};

export const generateMealPlan = async (calories: number, preferences: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate a simple one-day meal plan for a user eating 18:6 (2 meals + 1 snack). Target calories: ${calories}. Preferences: ${preferences}. Format as Markdown. Reply in Chinese.`,
    });
    return response.text || "无法生成饮食计划。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "抱歉，我现在无法生成饮食计划。";
  }
};