import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api, formatApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { BrutButton, BrutCard, PageTitle, SkillBadge, Stars } from "../components/UI";
import { ChatCircle, PaperPlaneTilt } from "@phosphor-icons/react";
import { toast } from "sonner";

export default function TeacherProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [skill, setSkill] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const r = await api.get(`/teachers/${id}`);
        setData(r.data);
        if (r.data.teacher.teach_skills?.length) {
          setSkill(r.data.teacher.teach_skills[0].name);
          setLevel(r.data.teacher.teach_skills[0].level);
        }
      } catch (e) {
        toast.error(formatApiError(e));
      }
    })();
  }, [id]);

  const sendRequest = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/requests", { teacher_id: id, skill, level, message });
      toast.success("Request sent!");
      navigate("/requests");
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <p>Loading…</p>;
  const t = data.teacher;
  const isMe = user?.id === t.id;

  return (
    <div className="max-w-5xl">
      <PageTitle title={`@${t.username}`} subtitle={t.bio || "No bio yet."} />

      <div className="grid lg:grid-cols-3 gap-6">
        <BrutCard className="lg:col-span-1">
          <div
            className="w-20 h-20 border-2 border-[#0A0A0A] flex items-center justify-center font-black text-3xl mb-4"
            style={{ background: t.avatar_color || "#B4F8C8" }}
          >
            {t.username[0]?.toUpperCase()}
          </div>
          <div className="flex items-center gap-2 mb-4">
            <Stars value={t.rating_avg || 0} size={18} />
            <span className="text-sm text-[#404040]">{t.rating_count || 0} reviews</span>
          </div>
          {t.experience && (
            <div className="mb-4">
              <div className="label-tag mb-1">Experience</div>
              <p className="text-sm">{t.experience}</p>
            </div>
          )}
          <div className="mb-4">
            <div className="label-tag mb-2">Teaches</div>
            <div className="flex flex-wrap gap-2">
              {t.teach_skills.map((s, i) => <SkillBadge key={i} skill={s} color="#B4F8C8" />)}
            </div>
          </div>
          {!isMe && (
            <Link to={`/chat/${t.id}`} className="w-full" data-testid="teacher-message-link">
              <BrutButton variant="secondary" className="w-full">
                <ChatCircle weight="bold" /> Message
              </BrutButton>
            </Link>
          )}
        </BrutCard>

        {!isMe && (
          <BrutCard className="lg:col-span-2" color="#FBE7C6">
            <h3 className="text-2xl font-black mb-2">Request a session</h3>
            <p className="text-sm text-[#404040] mb-4">
              Costs <strong>1 credit</strong> · You have <strong>{user.credits}</strong> credits.
            </p>
            <form onSubmit={sendRequest} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="label-tag mb-1.5 block">Skill</label>
                  <select
                    value={skill}
                    onChange={(e) => {
                      const found = t.teach_skills.find((x) => x.name === e.target.value);
                      setSkill(e.target.value);
                      if (found) setLevel(found.level);
                    }}
                    className="brut-input w-full"
                    data-testid="request-skill-select"
                  >
                    {t.teach_skills.map((s, i) => (
                      <option key={i} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-tag mb-1.5 block">Level</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="brut-input w-full"
                    data-testid="request-level-select"
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label-tag mb-1.5 block">Message (optional)</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell them what you'd like to learn"
                  rows={4}
                  className="brut-input w-full p-3"
                  style={{ height: "auto" }}
                  data-testid="request-message-input"
                />
              </div>
              <BrutButton type="submit" disabled={busy || user.credits < 1} data-testid="request-submit-button">
                <PaperPlaneTilt weight="bold" />
                {user.credits < 1 ? "Insufficient credits" : busy ? "Sending…" : "Send request"}
              </BrutButton>
            </form>
          </BrutCard>
        )}

        <BrutCard className="lg:col-span-3">
          <h3 className="text-xl font-black mb-4">Reviews ({data.reviews.length})</h3>
          {data.reviews.length === 0 ? (
            <p className="text-sm text-[#404040]">No reviews yet. Be the first to learn from {t.username}.</p>
          ) : (
            <div className="space-y-3">
              {data.reviews.map((r) => (
                <div key={r.id} className="brut-tag p-4 bg-white">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-bold">{r.reviewer_username}</div>
                    <Stars value={r.rating} />
                  </div>
                  <div className="text-xs text-[#404040] mb-1">{r.skill} · {new Date(r.created_at).toLocaleDateString()}</div>
                  {r.comment && <p className="text-sm">{r.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </BrutCard>
      </div>
    </div>
  );
}
