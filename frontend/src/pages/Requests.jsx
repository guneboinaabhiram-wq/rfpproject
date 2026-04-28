import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatApiError } from "../lib/api";
import { BrutButton, BrutCard, PageTitle } from "../components/UI";
import { Check, X } from "@phosphor-icons/react";
import { toast } from "sonner";

export default function Requests() {
  const [tab, setTab] = useState("inbox");
  const [inbox, setInbox] = useState([]);
  const [sent, setSent] = useState([]);

  const load = async () => {
    const [i, s] = await Promise.all([api.get("/requests/inbox"), api.get("/requests/sent")]);
    setInbox(i.data); setSent(s.data);
  };
  useEffect(() => { load(); }, []);

  const respond = async (id, action) => {
    try {
      await api.post(`/requests/${id}/respond`, { action });
      toast.success(`Request ${action}ed`);
      await load();
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  const StatusPill = ({ status }) => {
    const map = { pending: "#FBE7C6", accepted: "#B4F8C8", rejected: "#FFAEBC", scheduled: "#B4F8C8", completed: "#0A0A0A" };
    const fg = status === "completed" ? "#fff" : "#0A0A0A";
    return (
      <span
        className="brut-tag px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
        style={{ background: map[status] || "#fff", color: fg }}
      >
        {status}
      </span>
    );
  };

  const list = tab === "inbox" ? inbox : sent;

  return (
    <div className="max-w-5xl">
      <PageTitle title="Requests" subtitle="Manage incoming and outgoing session requests." />

      <div className="flex gap-3 mb-6">
        <button
          onClick={() => setTab("inbox")}
          className={`px-4 py-2 border-2 border-[#0A0A0A] font-bold ${tab === "inbox" ? "bg-[#B4F8C8] shadow-[3px_3px_0px_0px_#0A0A0A]" : "bg-white"}`}
          data-testid="tab-inbox"
        >
          Inbox ({inbox.length})
        </button>
        <button
          onClick={() => setTab("sent")}
          className={`px-4 py-2 border-2 border-[#0A0A0A] font-bold ${tab === "sent" ? "bg-[#B4F8C8] shadow-[3px_3px_0px_0px_#0A0A0A]" : "bg-white"}`}
          data-testid="tab-sent"
        >
          Sent ({sent.length})
        </button>
      </div>

      {list.length === 0 ? (
        <BrutCard>
          <p className="text-[#404040]">
            {tab === "inbox" ? "No incoming requests yet." : "You haven't sent any requests yet."}
          </p>
        </BrutCard>
      ) : (
        <div className="space-y-3">
          {list.map((r) => (
            <BrutCard key={r.id} data-testid={`request-${r.id}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="font-black text-lg">
                      {tab === "inbox" ? r.learner_username : `→ ${r.teacher_username}`}
                    </div>
                    <StatusPill status={r.status} />
                  </div>
                  <div className="text-sm text-[#404040]">
                    {r.level} <strong>{r.skill}</strong> · {new Date(r.created_at).toLocaleString()}
                  </div>
                  {r.message && <p className="text-sm mt-2 italic">"{r.message}"</p>}
                </div>
                {tab === "inbox" && r.status === "pending" && (
                  <div className="flex gap-2">
                    <BrutButton onClick={() => respond(r.id, "accept")} data-testid={`accept-${r.id}`}>
                      <Check weight="bold" /> Accept
                    </BrutButton>
                    <BrutButton onClick={() => respond(r.id, "reject")} variant="danger" data-testid={`reject-${r.id}`}>
                      <X weight="bold" /> Reject
                    </BrutButton>
                  </div>
                )}
                {r.status === "accepted" && (
                  <Link to="/sessions" data-testid={`schedule-link-${r.id}`}>
                    <BrutButton variant="accent">Schedule session</BrutButton>
                  </Link>
                )}
              </div>
            </BrutCard>
          ))}
        </div>
      )}
    </div>
  );
}
