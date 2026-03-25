import { askAi } from "../services/openRouter.service.js";

export const chat = async (req, res) => {
  try {
    const { messages, prompt } = req.body;

    let finalMessages = [];

    if (Array.isArray(messages) && messages.length > 0) {
      finalMessages = messages;
    } else if (typeof prompt === "string" && prompt.trim()) {
      finalMessages = [
        {
          role: "system",
          content: "You are a helpful AI assistant that provides friendly, concise, and professional interview coaching advice.",
        },
        {
          role: "user",
          content: prompt.trim(),
        },
      ];
    } else {
      return res.status(400).json({ message: "Please provide a prompt or messages." });
    }

    const aiResponse = await askAi(finalMessages);

    if (!aiResponse || !aiResponse.trim()) {
      return res.status(500).json({ message: "AI returned an empty response." });
    }

    return res.status(200).json({ message: aiResponse });
  } catch (error) {
    console.error("Chat controller error:", error.response?.data || error.message || error);
    return res.status(500).json({ message: error.message || "Chat request failed." });
  }
};
