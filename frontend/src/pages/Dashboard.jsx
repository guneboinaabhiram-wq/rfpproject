import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { BrutButton, BrutCard, PageTitle, SkillBadge, Stars, EmptyState } from "../components/UI";
import {
  Coins, Calendar, Star, Lightning, EnvelopeOpen, ArrowRight,
} from "@phosphor-icons/react";

export default function Dashboard() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState({ upcoming: [], past: [] });
  const [inbox, setInbox] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [s, r] = await Promise.all([
          api.get("/sessions"),
          api.get("/requests/inbox"),
        ]);
        setSessions(s.data);
        setInbox(r.data.filter((x) => x.status === "pending"));
      } catch (_) {}
    })();
  }, []);

  return (
    <div className="max-w-6xl">
      <PageTitle
        title={`Hi, ${user.username} 👋`}
        subtitle="Your skill exchange dashboard. Teach, learn, repeat."
        action={
          <BrutButton as={Link} to="/search" data-testid="dashboard-search-cta">
            Find a teacher <ArrowRight weight="bold" />
          </BrutButton>
        }
      />

      {/* Stat row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <BrutCard color="#B4F8C8" data-testid="stat-credits">
          <Coins size={28} weight="duotone" />
          <div className="text-4xl font-black mt-3">{user.credits}</div>
          <div className="label-tag mt-1">Credits</div>
        </BrutCard>
        <BrutCard color="#FFAEBC" data-testid="stat-upcoming">
          <Calendar size={28} weight="duotone" />
          <div className="text-4xl font-black mt-3">{sessions.upcoming.length}</div>
          <div className="label-tag mt-1">Upcoming</div>
        </BrutCard>
        <BrutCard color="#FBE7C6" data-testid="stat-past">
          <Lightning size={28} weight="duotone" />
          <div className="text-4xl font-black mt-3">{sessions.past.length}</div>
          <div className="label-tag mt-1">Completed</div>
        </BrutCard>
        <BrutCard color="#FFFFFF" data-testid="stat-rating">
          <Star size={28} weight="duotone" />
          <div className="text-4xl font-black mt-3">{user.rating_avg ? user.rating_avg.toFixed(1) : "—"}</div>
          <div className="label-tag mt-1">Your rating</div>
        </BrutCard>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Profile summary */}
        <BrutCard className="lg:col-span-1">
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-14 h-14 border-2 border-[#0A0A0A] flex items-center justify-center font-black text-2xl"
              style={{ background: user.avatar_color || "#B4F8C8" }}
            >
              {user.username[0]?.toUpperCase()}
            </div>
            <div>
              <h3 className="text-xl font-black">{user.username}</h3>
              <p className="text-sm text-[#404040]">{user.email}</p>
            </div>
          </div>
          {user.bio && <p className="text-sm mb-4">{user.bio}</p>}

          <div className="mb-4">
            <div className="label-tag mb-2">Teaches</div>
            <div className="flex flex-wrap gap-2">
              {user.teach_skills?.length ? (
                user.teach_skills.map((s, i) => <SkillBadge key={i} skill={s} color="#B4F8C8" />)
              ) : (
                <p className="text-xs text-[#404040]">No skills listed yet.</p>
              )}
            </div>
          </div>
          <div>
            <div className="label-tag mb-2">Wants to learn</div>
            <div className="flex flex-wrap gap-2">
              {user.learn_skills?.length ? (
                user.learn_skills.map((s, i) => <SkillBadge key={i} skill={s} color="#FFAEBC" />)
              ) : (
                <p className="text-xs text-[#404040]">No interests listed yet.</p>
              )}
            </div>
          </div>
          <div className="mt-4">
            <Link to="/settings" className="font-bold underline text-sm" data-testid="dashboard-edit-profile-link">
              Edit profile →
            </Link>
          </div>
        </BrutCard>

        {/* Upcoming */}
        <BrutCard className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-black">Upcoming sessions</h3>
            <Link to="/sessions" className="font-bold underline text-sm" data-testid="dashboard-all-sessions-link">All →</Link>
          </div>
          {sessions.upcoming.length === 0 ? (
            <p className="text-sm text-[#404040]">No upcoming sessions yet. Find a teacher to get started.</p>
          ) : (
            <div className="space-y-3">
              {sessions.upcoming.slice(0, 4).map((s) => (
                <div key={s.id} className="brut-tag p-4 flex flex-wrap items-center justify-between gap-3" data-testid={`upcoming-session-${s.id}`}>
                  <div>
                    <div className="font-bold">{s.skill} <span className="text-xs opacity-60">· {s.level}</span></div>
                    <div className="text-xs text-[#404040]">
                      {new Date(s.scheduled_at).toLocaleString()} · with{" "}
                      <strong>{user.id === s.teacher_id ? s.learner_username : s.teacher_username}</strong>
                    </div>
                  </div>
                  <a href={s.meeting_link} target="_blank" rel="noreferrer" className="font-bold underline text-sm">
                    Join link
                  </a>
                </div>
              ))}
            </div>
          )}
        </BrutCard>

        {/* Pending inbox */}
        <BrutCard className="lg:col-span-3" color="#FBE7C6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <EnvelopeOpen size={22} weight="duotone" />
              <h3 className="text-xl font-black">Pending requests for you</h3>
            </div>
            <Link to="/requests" className="font-bold underline text-sm" data-testid="dashboard-all-requests-link">All →</Link>
          </div>
          {inbox.length === 0 ? (
            <p className="text-sm text-[#404040]">Nothing pending. When learners request you, they'll show up here.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {inbox.slice(0, 4).map((r) => (
                <Link
                  to="/requests"
                  key={r.id}
                  className="brut bg-white p-4 brut-press"
                  data-testid={`pending-request-${r.id}`}
                >
                  <div className="font-bold">{r.learner_username}</div>
                  <div className="text-sm text-[#404040]">
                    wants {r.level} <strong>{r.skill}</strong>
                  </div>
                  {r.message && <p className="text-xs mt-2 italic">"{r.message}"</p>}
                </Link>
              ))}
            </div>
          )}
        </BrutCard>
      </div>
    </div>
  );
}
