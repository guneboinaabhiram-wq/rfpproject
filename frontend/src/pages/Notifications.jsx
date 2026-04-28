import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { BrutButton, BrutCard, PageTitle } from "../components/UI";
import { Check, Bell } from "@phosphor-icons/react";

export default function Notifications() {
  const [items, setItems] = useState([]);

  const load = async () => {
    const { data } = await api.get("/notifications");
    setItems(data);
  };
  useEffect(() => { load(); }, []);

  const markAllRead = async () => {
    await api.post("/notifications/read-all");
    load();
  };

  return (
    <div className="max-w-3xl">
      <PageTitle
        title="Notifications"
        subtitle="Updates on your requests, sessions, and credits."
        action={
          items.some((n) => !n.read) ? (
            <BrutButton onClick={markAllRead} variant="secondary" data-testid="mark-all-read">
              <Check weight="bold" /> Mark all read
            </BrutButton>
          ) : null
        }
      />

      {items.length === 0 ? (
        <BrutCard>
          <div className="flex flex-col items-center text-center py-6">
            <Bell size={48} weight="duotone" />
            <p className="text-[#404040] mt-3">No notifications yet.</p>
          </div>
        </BrutCard>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Link
              key={n.id}
              to={n.link || "#"}
              data-testid={`notif-${n.id}`}
              className={`block brut p-4 brut-press ${n.read ? "bg-white" : "bg-[#FBE7C6]"}`}
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 border-2 border-[#0A0A0A] bg-white flex items-center justify-center mt-0.5">
                  <Bell size={16} weight="duotone" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold">{n.message}</p>
                  <p className="text-xs text-[#404040] mt-1">{new Date(n.created_at).toLocaleString()}</p>
                </div>
                {!n.read && <span className="w-2 h-2 bg-[#FF3B30] rounded-full mt-2" />}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
