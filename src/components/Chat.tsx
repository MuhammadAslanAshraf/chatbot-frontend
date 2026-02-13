import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

interface Message {
  id: string;
  content: string;
  role: "user" | "assistant";
  created_at: string;
}

const Chat: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const userId = "11111111-1111-2222-3333-111111111111"; // example UUID

  // 🔹 Fetch Messages from Supabase
  const fetchMessages = async () => {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) console.error("Supabase error:", error);
    else setMessages(data as Message[]);
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  // 🔹 Send Message with Streaming
  const handleSend = async () => {
    if (!input.trim()) return;

    setLoading(true);

    try {
      // 1️⃣ Add user message locally first
      const userMessage: Message = {
        id: Date.now().toString(),
        content: input,
        role: "user",
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMessage]);

      const res = await fetch(
        "https://chatbot-backend-ecru-five.vercel.app/api/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_id: userId,
            message: input,
          }),
        },
      );

      setInput("");

      if (!res.body) throw new Error("No response body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let assistantMessage: Message = {
        id: Date.now().toString() + "-assistant",
        content: "",
        role: "assistant",
        created_at: new Date().toISOString(),
      };

      // 2️⃣ Add empty assistant message to show typing indicator
      setMessages((prev) => [...prev, assistantMessage]);

      // 3️⃣ Stream response word by word
      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        const chunk = decoder.decode(value);
        assistantMessage.content += chunk;
        setMessages((prev) => {
          const others = prev.filter((m) => m.id !== assistantMessage.id);
          return [...others, assistantMessage];
        });
      }

      // 4️⃣ Save assistant message to Supabase
      await supabase.from("messages").insert({
        id: assistantMessage.id,
        content: assistantMessage.content,
        role: "assistant",
        created_at: assistantMessage.created_at,
      });
    } catch (error) {
      console.error("Error:", error);
    }

    setLoading(false);
  };
  const hasStarted = messages.length > 0;
  const InputComponent = (
    <div>
      <div className="flex items-end gap-3 max-w-[700px] mx-auto">
        <div className="flex-1 relative  ">
          {/* Input with tool-like floating label */}
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder=" "
            rows={1}
            className={`${!hasStarted ? "w-full":"w-[500px]"} px-5 py-4 bg-white border border-indigo-100 rounded-2xl focus:outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-200/50 transition-all resize-none text-sm placeholder:text-transparent peer`}
          />
          <span className="absolute left-5 top-4 text-sm rounded-full text-slate-400 transition-all peer-focus:text-xs peer-focus:-top-2 peer-focus:left-4 peer-focus:px-2 peer-focus:bg-white peer-focus:text-indigo-500 peer-placeholder-shown:text-base peer-placeholder-shown:top-4 peer-placeholder-shown:text-slate-400 peer-focus:text-xs pointer-events-none">
            Message...
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Tool-like action buttons */}
          <button className="p-3.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.586 6.586a6 6 0 106.656 6.656"
              />
            </svg>
          </button>

          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className={`
                p-3.5 rounded-xl transition-all
                ${
                  loading || !input.trim()
                    ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md hover:shadow-lg hover:scale-105 active:scale-100"
                }
              `}
          >
            {loading ? (
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            ) : (
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Tool status bar */}
      <div className="flex items-center justify-between mt-3 px-2">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs font-mono text-slate-400">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
            System Ready
          </span>
        </div>
        <span className="text-xs font-mono text-slate-400">
          v2.1.0 • Enterprise
        </span>
      </div>
    </div>
  );
  return (
    <div className="max-w-[700px] mx-auto h-screen flex flex-col ">
      {!hasStarted ? (
        <div className="h-full  flex items-center justify-center transition-all duration-500">
          <div className="w-full max-w-[700px] px-4">{InputComponent}</div>
        </div>
      ) : (
        <div className="flex-1 p-6 space-y-4">
          {/* AI Brand Header - Only show when no messages */}
          {messages.length === 0 && (
            <div className="flex justify-center items-center h-full">
              <span className="text-white bg-gradient-to-r from-indigo-600 to-indigo-700 px-6 py-3 rounded-xl shadow-lg font-medium tracking-wide">
                XerOne AI Assistant
              </span>
            </div>
          )}

          {/* Messages */}
          <div className="pb-40">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start "}`}
            >
              <div
                className={`
                relative max-w-[75%] px-5 py-1
                ${
                  msg.role === "user"
                    ? "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-2xl rounded-tr-md shadow-md"
                    : "bg-white/90 backdrop-blur-sm border border-indigo-100/50 text-slate-700 rounded-2xl rounded-tl-md shadow-sm"
                }
                ${msg.content === "" && msg.role === "assistant" ? "min-w-[100px]" : ""}
              `}
              >
                {/* Tool-like corner accent */}
                <div
                  className={`absolute top-0 ${msg.role === "user" ? "right-0" : "left-0"} w-3 h-3 border-t-2 border-l-2 ${msg.role === "user" ? "border-white/30 border-t border-r" : "border-indigo-300/50"} rounded-tl-2xl`}
                ></div>

                {msg.content === "" && msg.role === "assistant" ? (
                  // Show typing animation in the message bubble
                  <div className="flex items-center gap-2 py-3">
                    <span className="text-xs font-mono text-indigo-400 uppercase tracking-wider">
                      Processing
                    </span>
                    <div className="flex items-center gap-1.5 ml-1">
                      <div className="w-1.5 h-1.5 bg-indigo-400/60 rounded-full animate-pulse"></div>
                      <div className="w-1.5 h-1.5 bg-indigo-400/60 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                      <div className="w-1.5 h-1.5 bg-indigo-400/60 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed font-light tracking-wide">
                    {msg.content}
                  </p>
                )}

                {/* Timestamp - only show for messages with content */}
                {msg.content !== "" && (
                  <p
                    className={`text-[10px] mt-1.5 ${msg.role === "user" ? "text-indigo-200" : "text-slate-400"} font-mono opacity-70`}
                  >
                    {new Date(msg.created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                )}
              </div>
            </div>
          ))}
</div>
          <div className="p-5 backdrop-blur-sm border-t bg-black  fixed bottom-0">
            {InputComponent}
          </div>
        </div>
      )}
    </div>
  );
};

export default Chat;
