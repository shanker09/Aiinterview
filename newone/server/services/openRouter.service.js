import axios from "axios";

const OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions";
const OPENROUTER_CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";

export const askAi = async (messages) => {
  try {
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      throw new Error("Messages array is empty.");
    }

    const openAiKey = process.env.OPENAI_API_KEY;
    const openRouterKey = process.env.OPENROUTER_API_KEY;

    const body = {
      model: "gpt-4o-mini",
      messages,
    };

    if (openAiKey) {
      const response = await axios.post(OPENAI_CHAT_URL, body, {
        headers: {
          Authorization: `Bearer ${openAiKey}`,
          "Content-Type": "application/json",
        },
      });
      const content = response?.data?.choices?.[0]?.message?.content;
      if (!content || !content.trim()) {
        throw new Error("AI returned empty response.");
      }
      return content;
    }

    if (openRouterKey) {
      const response = await axios.post(OPENROUTER_CHAT_URL, body, {
        headers: {
          Authorization: `Bearer ${openRouterKey}`,
          "Content-Type": "application/json",
        },
      });
      const content = response?.data?.choices?.[0]?.message?.content;
      if (!content || !content.trim()) {
        throw new Error("AI returned empty response.");
      }
      return content;
    }

    throw new Error("No AI API key configured.");
  } catch (error) {
    console.error("AI service error:", error.response?.data || error.message);
    throw new Error("AI service error");
  }
};
