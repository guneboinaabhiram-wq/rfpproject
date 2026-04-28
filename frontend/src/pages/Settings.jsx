import { useEffect, useState } from "react";
import { api, formatApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { BrutButton, BrutCard, PageTitle, SkillBadge } from "../components/UI";
import { Plus, X } from "@phosphor-icons/react";
import { toast } from "sonner";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

function SkillEditor({ title, color, skills, onChange, testidPrefix }) {
  const [name, setName] = useState("");
  const [level, setLevel] = useState("Beginner");

  const add = () => {
    const n = name.trim();
    if (!n) return;
    if (skills.find((s) => s.name.toLowerCase() === n.toLowerCase())) return;
    onChange([...skills, { name: n, level }]);
    setName("");
    setLevel("Beginner");
  };

  const remove = (idx) => onChange(skills.filter((_, i) => i !== idx));

  return (
    <BrutCard>
      <h3 className="text-xl font-black mb-3">{title}</h3>
      <div className="flex flex-wrap gap-2 mb-4 min-h-[28px]">
        {skills.length === 0 ? (
          <p className="text-sm text-[#404040]">None yet.</p>
        ) : (
          skills.map((s, i) => (
            <span
              key={i}
              className="brut-tag px-2.5 py-1 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
              style={{ background: color }}
              data-testid={`${testidPrefix}-skill-${i}`}
            >
              {s.name}
              <span className="text-[10px] opacity-70">· {s.level}</span>
              <button onClick={() => remove(i)} className="ml-1" data-testid={`${testidPrefix}-remove-${i}`}>
                <X size={12} weight="bold" />
              </button>
            </span>
          ))
        )}
      </div>
      <div className="grid sm:grid-cols-[1fr_140px_auto] gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Skill name"
          className="brut-input"
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
          data-testid={`${testidPrefix}-name-input`}
        />
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="brut-input"
          data-testid={`${testidPrefix}-level-select`}
        >
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <BrutButton type="button" onClick={add} variant="secondary" data-testid={`${testidPrefix}-add-button`}>
          <Plus weight="bold" /> Add
        </BrutButton>
      </div>
    </BrutCard>
  );
}

export default function Settings() {
  const { user, refresh } = useAuth();
  const [bio, setBio] = useState("");
  const [experience, setExperience] = useState("");
  const [teach, setTeach] = useState([]);
  const [learn, setLearn] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    setBio(user.bio || "");
    setExperience(user.experience || "");
    setTeach(user.teach_skills || []);
    setLearn(user.learn_skills || []);
  }, [user]);

  const save = async () => {
    setBusy(true);
    try {
      await api.put("/users/me", {
        bio,
        experience,
        teach_skills: teach,
        learn_skills: learn,
      });
      await refresh();
      toast.success("Profile saved");
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-4xl">
      <PageTitle
        title="Settings"
        subtitle="Update your profile and the skills you teach or want to learn."
        action={<BrutButton onClick={save} disabled={busy} data-testid="settings-save-button">{busy ? "Saving…" : "Save changes"}</BrutButton>}
      />

      <BrutCard className="mb-5">
        <h3 className="text-xl font-black mb-3">About you</h3>
        <div className="space-y-3">
          <div>
            <label className="label-tag mb-1.5 block">Bio</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              placeholder="Tell others about you…"
              className="brut-input w-full p-3"
              style={{ height: "auto" }}
              data-testid="settings-bio-input"
            />
          </div>
          <div>
            <label className="label-tag mb-1.5 block">Experience</label>
            <input
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="e.g. 5 years of Python development"
              className="brut-input w-full"
              data-testid="settings-experience-input"
            />
          </div>
        </div>
      </BrutCard>

      <div className="grid lg:grid-cols-2 gap-5">
        <SkillEditor
          title="Skills I teach"
          color="#B4F8C8"
          skills={teach}
          onChange={setTeach}
          testidPrefix="teach"
        />
        <SkillEditor
          title="Skills I want to learn"
          color="#FFAEBC"
          skills={learn}
          onChange={setLearn}
          testidPrefix="learn"
        />
      </div>

      <div className="mt-6 flex justify-end">
        <BrutButton onClick={save} disabled={busy} data-testid="settings-save-button-bottom">
          {busy ? "Saving…" : "Save changes"}
        </BrutButton>
      </div>
    </div>
  );
}
