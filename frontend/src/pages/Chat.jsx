import { useEffect, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { api, formatApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { BrutCard, PageTitle } from "../components/UI";
import { PaperPlaneTilt } from "@phosphor-icons/react";
import { toast } from "sonner";

export default function Chat() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [other, setOther] = useState(null);
  const [content, setContent] = useState("");
  const scrollRef = useRef();

  const loadConversations = async () => {
    try {
      const { data } = await api.get("/conversations");
      setConversations(data);
    } catch (_) {}
  };

  const loadMessages = async () => {
    if (!userId) return;
    try {
      const { data } = await api.get(`/messages/${userId}`);
      setMessages(data.messages);
      setOther(data.other);
    } catch (_) {}
  };

  useEffect(() => { loadConversations(); }, []);
  useEffect(() => { loadMessages(); }, [userId]);

  // Poll for new messages every 4s while in a conversation
  useEffect(() => {
    if (!userId) return;
    const id = setInterval(loadMessages, 4000);
    return () => clearInterval(id);
  }, [userId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages.length]);

  const send = async (e) => {
    e.preventDefault();
    if (!content.trim() || !userId) return;
    try {
      await api.post("/messages", { to_user_id: userId, content: content.trim() });
      setContent("");
      await loadMessages();
      await loadConversations();
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  return (
    <div className="max-w-6xl">
      <PageTitle title="Messages" subtitle="Chat with teachers and learners." />

      <div className="grid lg:grid-cols-[280px_1fr] gap-5 h-[70vh]">
        {/* Conversations list */}
        <BrutCard className="!p-0 overflow-hidden flex flex-col">
          <div className="border-b-2 border-[#0A0A0A] p-4 bg-[#FBE7C6]">
            <div className="label-tag">Conversations</div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="p-4 text-center">
                <img
                  src="https://static.prod-images.emergentagent.com/jobs/831cd2ba-8eb0-4224-91a7-197005d86190/images/3cdf225c558f8036d1086688110c1de8bd3f9e0457b7969f20d693d4be116ba3.png"
                  alt="Empty chat"
                  className="w-32 h-32 mx-auto object-contain"
                />
                <p className="text-sm text-[#404040]">No conversations yet. Find a teacher to start chatting.</p>
                <Link to="/search" className="mt-2 inline-block font-bold underline text-sm">
                  Find teachers →
                </Link>
              </div>
            ) : (
              conversations.map((c) => {
                const active = c.user_id === userId;
                return (
                  <button
                    key={c.user_id}
                    onClick={() => navigate(`/chat/${c.user_id}`)}
                    data-testid={`conv-${c.user_id}`}
                    className={`w-full text-left px-4 py-3 border-b-2 border-[#0A0A0A] flex items-center gap-3 ${active ? "bg-[#B4F8C8]" : "bg-white hover:bg-[#FBE7C6]"} transition-colors`}
                  >
                    <div
                      className="w-10 h-10 border-2 border-[#0A0A0A] flex items-center justify-center font-bold"
                      style={{ background: c.avatar_color }}
                    >
                      {c.username[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold flex items-center gap-2">
                        {c.username}
                        {c.unread > 0 && (
                          <span className="text-[10px] font-bold bg-[#FFAEBC] border border-[#0A0A0A] px-1.5">
                            {c.unread}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#404040] truncate">{c.last_message}</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </BrutCard>

        {/* Conversation panel */}
        <BrutCard className="!p-0 overflow-hidden flex flex-col">
          {!userId ? (
            <div className="flex-1 flex items-center justify-center text-[#404040]">
              Select a conversation, or message a teacher from their profile.
            </div>
          ) : (
            <>
              <div className="border-b-2 border-[#0A0A0A] p-4 bg-white flex items-center gap-3">
                <div
                  className="w-9 h-9 border-2 border-[#0A0A0A] flex items-center justify-center font-bold"
                  style={{ background: other?.avatar_color || "#B4F8C8" }}
                >
                  {other?.username?.[0]?.toUpperCase()}
                </div>
                <div className="font-black text-lg">{other?.username || "Loading…"}</div>
              </div>
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2 bg-[#FDFDF9]">
                {messages.length === 0 && (
                  <p className="text-center text-sm text-[#404040] mt-8">Say hi 👋</p>
                )}
                {messages.map((m) => {
                  const mine = m.from_id === user.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className="brut-tag max-w-[75%] p-3"
                        style={{ background: mine ? "#B4F8C8" : "#FFFFFF" }}
                        data-testid={`msg-${m.id}`}
                      >
                        <div className="text-sm">{m.content}</div>
                        <div className="text-[10px] text-[#404040] mt-1">{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={send} className="border-t-2 border-[#0A0A0A] p-3 flex gap-2 bg-white">
                <input
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Type a message…"
                  className="brut-input flex-1"
                  data-testid="message-input"
                />
                <button
                  type="submit"
                  className="px-4 h-11 border-2 border-[#0A0A0A] bg-[#B4F8C8] shadow-[4px_4px_0px_0px_#0A0A0A] brut-press font-bold flex items-center gap-2"
                  data-testid="message-send-button"
                >
                  <PaperPlaneTilt weight="bold" /> Send
                </button>
              </form>
            </>
          )}
        </BrutCard>
      </div>
    </div>
  );
}
