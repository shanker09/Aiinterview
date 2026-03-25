import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import { ServerUrl } from "../config";
import { BsSend, BsRobot } from "react-icons/bs";
import { motion } from "motion/react";

const initialAssistantMessage = `Hi there! I'm your AI interview coach. Ask me anything about interviews, resume tips, or how to answer common questions.`;

export default function Chat() {
  const { userData } = useSelector((state) => state.user);
  const navigate = useNavigate();

  const [messages, setMessages] = useState([
    { role: "assistant", content: initialAssistantMessage },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  // User can chat without logging in (login page removed)
  // If you want to re-enable auth, restore the /auth route and login flow.

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMessage = { role: "user", type: "text", content: trimmed };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await axios.post(
        ServerUrl + "/api/chat",
        { messages: [...messages, userMessage] },
        { withCredentials: true }
      );

      const message = response.data?.message || "Sorry, I didn't understand that.";
      setMessages((prev) => [...prev, { role: "assistant", content: message }]);
    } catch (err) {
      const fallback =
        err?.response?.data?.message ||
        "Oops, I couldn't connect to the AI service right now. Please try again.";
      setMessages((prev) => [...prev, { role: "assistant", type: "text", content: fallback }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const startNewChat = () => {
      setMessages([{ role: "assistant", content: initialAssistantMessage }]);
    setInput("");
  };

  return (
    <div className="min-h-screen bg-page-bg flex flex-col items-center p-4 sm:p-6">
      <div className="w-full max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="glass glass-strong rounded-3xl border border-white/20 shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-6 py-5 border-b border-white/15">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-500/20 text-emerald-50 p-2 rounded-xl">
                <BsRobot size={20} />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-white">AI Chat Assistant</h1>
                <p className="text-xs text-white/70">Chat with the AI to practice interviews or get tips.</p>
              </div>
            </div>
            <button
              onClick={startNewChat}
              className="text-sm font-semibold text-white/80 hover:text-white transition"
            >
              New Chat
            </button>
          </div>

          <div className="h-[60vh] overflow-y-auto px-6 py-5 space-y-4 bg-white/10">
            {messages.map((msg, index) => (
              <div
                key={`${msg.role}-${index}`}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${
                    msg.role === "user"
                      ? "bg-emerald-600 text-white"
                      : "bg-white/10 text-white"
                  }`}
                >
                  <div className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</div>
                  <div className="mt-2 text-[11px] text-white/60">
                    {msg.role === "user" ? "You" : "AI"}
                  </div>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="px-6 py-4 border-t border-white/15 bg-white/5">
            <div className="flex gap-3 items-end">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                placeholder="Ask a question or request interview advice..."
                className="flex-1 resize-none rounded-2xl bg-white/10 border border-white/20 px-4 py-3 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                className="flex items-center justify-center rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow hover:bg-emerald-600 disabled:bg-white/20 disabled:text-white/50"
              >
                {loading ? "Thinking..." : "Send"}
                <BsSend className="ml-2" />
              </button>
            </div>
          </div>
        </motion.div>

        <p className="mt-4 text-xs text-white/60 text-center">
          Tip: Use a few keywords like "behavioral", "technical", or "resume review" to get better answers.
        </p>
      </div>
    </div>
  );
}
