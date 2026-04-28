import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { BrutButton, BrutCard, PageTitle, SkillBadge, Stars } from "../components/UI";
import { MagnifyingGlass } from "@phosphor-icons/react";

const LEVELS = ["Any", "Beginner", "Intermediate", "Advanced"];

export default function Search() {
  const [skill, setSkill] = useState("");
  const [level, setLevel] = useState("Any");
  const [teachers, setTeachers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);

  const search = async (e) => {
    e?.preventDefault();
    setBusy(true);
    try {
      const params = {};
      if (skill) params.skill = skill;
      if (level) params.level = level;
      const { data } = await api.get("/teachers/search", { params });
      setTeachers(data);
      setSearched(true);
    } finally {
      setBusy(false);
    }
  };

  // initial load: show all teachers
  useEffect(() => { search(); /* eslint-disable-next-line */ }, []);

  return (
    <div className="max-w-6xl">
      <PageTitle title="Find a teacher" subtitle="Search by skill and level. Send a request to anyone you connect with." />

      <BrutCard className="mb-6">
        <form onSubmit={search} className="grid sm:grid-cols-[1fr_180px_auto] gap-3 items-end">
          <div>
            <label className="label-tag mb-1.5 block">Skill</label>
            <input
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              placeholder="e.g. Guitar, Python, Spanish"
              className="brut-input w-full"
              data-testid="search-skill-input"
            />
          </div>
          <div>
            <label className="label-tag mb-1.5 block">Level</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="brut-input w-full"
              data-testid="search-level-select"
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          <BrutButton type="submit" disabled={busy} data-testid="search-submit-button">
            <MagnifyingGlass weight="bold" /> {busy ? "Searching…" : "Search"}
          </BrutButton>
        </form>
      </BrutCard>

      {teachers.length === 0 ? (
        <BrutCard>
          <p className="text-[#404040]">
            {searched ? "No teachers match your search yet. Try a different skill or level." : "Loading teachers…"}
          </p>
        </BrutCard>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {teachers.map((t) => (
            <Link
              key={t.id}
              to={`/teachers/${t.id}`}
              className="brut bg-white p-5 brut-press"
              data-testid={`teacher-card-${t.id}`}
            >
              <div className="flex items-center gap-3 mb-3">
                <div
                  className="w-12 h-12 border-2 border-[#0A0A0A] flex items-center justify-center font-black text-xl"
                  style={{ background: t.avatar_color || "#B4F8C8" }}
                >
                  {t.username[0]?.toUpperCase()}
                </div>
                <div>
                  <div className="font-black text-lg">{t.username}</div>
                  <div className="flex items-center gap-2 text-xs text-[#404040]">
                    <Stars value={t.rating_avg || 0} />
                    <span>{t.rating_count || 0} reviews</span>
                  </div>
                </div>
              </div>
              {t.bio && <p className="text-sm text-[#404040] mb-3 line-clamp-2">{t.bio}</p>}
              <div className="flex flex-wrap gap-1.5">
                {t.teach_skills.slice(0, 4).map((s, i) => (
                  <SkillBadge key={i} skill={s} color="#B4F8C8" />
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
