import { useState, useRef, useEffect } from "react";
import { trpc } from "@/providers/trpc";
import {
  Send,
  KeyRound,
  Bot,
  User,
  Loader2,
  ChevronRight,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatPanelProps {
  open: boolean;
  onToggle: () => void;
}

export default function ChatPanel({ open, onToggle }: ChatPanelProps) {
  const [apiKey, setApiKey] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("anthropic_api_key") || "";
    }
    return "";
  });
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hello! I'm FloodWatch AI. Ask me about flood risk, snow melt predictions, or how to interpret the simulation data.",
    },
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const chatMutation = trpc.ai.chat.useMutation({
    onSuccess: (data) => {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);
    },
    onError: (err) => {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Error: ${err.message}. Please check your API key and try again.`,
        },
      ]);
    },
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || chatMutation.isPending) return;
    if (!apiKey.trim()) {
      setShowKeyInput(true);
      return;
    }

    const userMsg = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);

    chatMutation.mutate({
      apiKey,
      message: userMsg,
      history: messages,
    });
  };

  const handleSaveKey = () => {
    localStorage.setItem("anthropic_api_key", apiKey);
    setShowKeyInput(false);
  };

  return (
    <div
      className={`flex flex-col border-l border-white/10 bg-[#0d170d] transition-all duration-300 ${
        open ? "w-80 min-w-80" : "w-12 min-w-12"
      }`}
    >
      {/* Toggle header */}
      <div className="flex items-center justify-between p-3 border-b border-white/10 h-12">
        {open && (
          <span className="text-xs font-semibold text-[#8fa88a] uppercase tracking-wider">
            FloodWatch AI
          </span>
        )}
        <button
          onClick={onToggle}
          className="p-1 rounded hover:bg-white/10 text-[#8fa88a] transition-colors"
          title={open ? "Close panel" : "Open AI chat"}
        >
          {open ? (
            <PanelRightClose size={16} />
          ) : (
            <PanelRightOpen size={16} />
          )}
        </button>
      </div>

      {open && (
        <>
          {/* API Key input */}
          {showKeyInput && (
            <div className="p-3 border-b border-white/10 bg-[#111d11]">
              <div className="flex items-center gap-2 mb-2">
                <KeyRound size={12} className="text-[#4ade80]" />
                <span className="text-[10px] text-[#8fa88a] uppercase tracking-wider font-semibold">
                  Anthropic API Key
                </span>
              </div>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-ant-..."
                className="w-full bg-[#0a0f0a] border border-white/10 rounded px-2 py-1.5 text-[11px] text-[#e8f0e2] placeholder-[#5a705a] focus:outline-none focus:border-[#4ade80]/40 font-mono"
              />
              <div className="flex gap-2 mt-2">
                <button
                  onClick={handleSaveKey}
                  className="flex-1 bg-[#22c55e15] border border-[#22c55e40] text-[#4ade80] text-[10px] font-semibold py-1.5 rounded hover:bg-[#22c55e25] transition-colors"
                >
                  Save Key
                </button>
                <button
                  onClick={() => setShowKeyInput(false)}
                  className="flex-1 bg-white/5 border border-white/10 text-[#8fa88a] text-[10px] font-semibold py-1.5 rounded hover:bg-white/10 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {!showKeyInput && !apiKey && (
            <button
              onClick={() => setShowKeyInput(true)}
              className="flex items-center gap-2 p-3 border-b border-white/10 text-[10px] text-[#8fa88a] hover:text-[#4ade80] transition-colors"
            >
              <KeyRound size={12} />
              <span>Enter Anthropic API key to chat</span>
              <ChevronRight size={12} />
            </button>
          )}

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-3 space-y-3"
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex gap-2 ${
                  msg.role === "user" ? "flex-row-reverse" : ""
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                    msg.role === "user"
                      ? "bg-[#378ADD]/20 text-[#85B7EB]"
                      : "bg-[#22c55e]/15 text-[#4ade80]"
                  }`}
                >
                  {msg.role === "user" ? (
                    <User size={12} />
                  ) : (
                    <Bot size={12} />
                  )}
                </div>
                <div
                  className={`max-w-[85%] text-[11px] leading-relaxed rounded-lg px-3 py-2 ${
                    msg.role === "user"
                      ? "bg-[#378ADD]/15 text-[#e8f0e2] border border-[#378ADD]/20"
                      : "bg-[#111d11] text-[#8fa88a] border border-white/10"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {chatMutation.isPending && (
              <div className="flex gap-2">
                <div className="w-6 h-6 rounded-full bg-[#22c55e]/15 text-[#4ade80] flex items-center justify-center flex-shrink-0">
                  <Bot size={12} />
                </div>
                <div className="bg-[#111d11] border border-white/10 rounded-lg px-3 py-2 flex items-center gap-2">
                  <Loader2 size={12} className="animate-spin text-[#4ade80]" />
                  <span className="text-[10px] text-[#5a705a]">
                    Thinking...
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-white/10">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Ask about flood risk..."
                className="flex-1 bg-[#0a0f0a] border border-white/10 rounded px-3 py-2 text-[11px] text-[#e8f0e2] placeholder-[#5a705a] focus:outline-none focus:border-[#4ade80]/40"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || chatMutation.isPending}
                className="p-2 bg-[#22c55e15] border border-[#22c55e40] text-[#4ade80] rounded hover:bg-[#22c55e25] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send size={14} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
