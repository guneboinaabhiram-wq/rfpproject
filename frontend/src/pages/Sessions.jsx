import { useEffect, useState } from "react";
import { api, formatApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { BrutButton, BrutCard, PageTitle, Stars } from "../components/UI";
import { Calendar, VideoCamera, Check, Star } from "@phosphor-icons/react";
import { toast } from "sonner";

function ScheduleModal({ request, onClose, onScheduled }) {
  const [datetime, setDatetime] = useState("");
  const [duration, setDuration] = useState(60);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      // Convert local datetime to ISO with timezone
      const iso = new Date(datetime).toISOString();
      await api.post("/sessions/schedule", {
        request_id: request.id,
        scheduled_at: iso,
        duration_minutes: duration,
        meeting_link: link,
      });
      toast.success("Session scheduled!");
      onScheduled();
      onClose();
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#0A0A0A]/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="brut bg-white w-full max-w-md p-6" onClick={(e) => e.stopPropagation()} data-testid="schedule-modal">
        <h3 className="text-2xl font-black mb-2">Schedule session</h3>
        <p className="text-sm text-[#404040] mb-4">
          {request.skill} · {request.level} with{" "}
          <strong>{request.teacher_username || request.learner_username}</strong>
        </p>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="label-tag mb-1.5 block">Date & time</label>
            <input
              type="datetime-local"
              required
              value={datetime}
              onChange={(e) => setDatetime(e.target.value)}
              className="brut-input w-full"
              data-testid="schedule-datetime-input"
            />
          </div>
          <div>
            <label className="label-tag mb-1.5 block">Duration (minutes)</label>
            <input
              type="number"
              min={15}
              step={15}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="brut-input w-full"
              data-testid="schedule-duration-input"
            />
          </div>
          <div>
            <label className="label-tag mb-1.5 block">Meeting link</label>
            <input
              type="url"
              required
              placeholder="https://meet.google.com/... or https://zoom.us/..."
              value={link}
              onChange={(e) => setLink(e.target.value)}
              className="brut-input w-full"
              data-testid="schedule-link-input"
            />
            <p className="text-xs text-[#404040] mt-1">Paste your Zoom, Google Meet, or any video call link.</p>
          </div>
          <div className="flex gap-2 pt-2">
            <BrutButton type="submit" disabled={busy} data-testid="schedule-submit-button">
              {busy ? "Scheduling…" : "Confirm"}
            </BrutButton>
            <BrutButton type="button" variant="secondary" onClick={onClose} data-testid="schedule-cancel-button">Cancel</BrutButton>
          </div>
        </form>
      </div>
    </div>
  );
}

function ReviewModal({ session, onClose, onDone }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/reviews", { session_id: session.id, rating, comment });
      toast.success("Thanks for your review!");
      onDone();
      onClose();
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#0A0A0A]/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="brut bg-white w-full max-w-md p-6" onClick={(e) => e.stopPropagation()} data-testid="review-modal">
        <h3 className="text-2xl font-black mb-4">Rate {session.teacher_username}</h3>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label-tag mb-2 block">Rating</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => setRating(n)}
                  data-testid={`star-${n}`}
                  className="p-1"
                >
                  <Star size={32} weight={n <= rating ? "fill" : "regular"} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label-tag mb-1.5 block">Comment</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              className="brut-input w-full p-3"
              style={{ height: "auto" }}
              data-testid="review-comment-input"
            />
          </div>
          <div className="flex gap-2">
            <BrutButton type="submit" disabled={busy} data-testid="review-submit-button">{busy ? "Saving…" : "Submit review"}</BrutButton>
            <BrutButton type="button" variant="secondary" onClick={onClose}>Cancel</BrutButton>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Sessions() {
  const { user, refresh } = useAuth();
  const [data, setData] = useState({ upcoming: [], past: [] });
  const [acceptedRequests, setAcceptedRequests] = useState([]);
  const [scheduleFor, setScheduleFor] = useState(null);
  const [reviewFor, setReviewFor] = useState(null);
  const [reviewedIds, setReviewedIds] = useState(new Set());

  const load = async () => {
    const [s, sent, inbox] = await Promise.all([
      api.get("/sessions"),
      api.get("/requests/sent"),
      api.get("/requests/inbox"),
    ]);
    setData(s.data);
    const accepted = [...sent.data, ...inbox.data].filter((r) => r.status === "accepted");
    setAcceptedRequests(accepted);
  };
  useEffect(() => { load(); }, []);

  const complete = async (id) => {
    try {
      await api.post(`/sessions/${id}/complete`);
      toast.success("Session completed. Credits transferred!");
      await load();
      await refresh();
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  const SessionRow = ({ s, isPast }) => {
    const otherName = user.id === s.teacher_id ? s.learner_username : s.teacher_username;
    const dt = new Date(s.scheduled_at);
    return (
      <BrutCard className="!p-5" data-testid={`session-${s.id}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="font-black text-lg">{s.skill} <span className="opacity-60 text-sm">· {s.level}</span></div>
            <div className="text-sm text-[#404040]">
              {dt.toLocaleString()} · {s.duration_minutes} min · with <strong>{otherName}</strong>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <a href={s.meeting_link} target="_blank" rel="noreferrer" className="font-bold underline text-sm inline-flex items-center gap-1">
                <VideoCamera weight="bold" size={16} /> Join meeting
              </a>
              {s.status === "completed" && (
                <span className="brut-tag bg-[#B4F8C8] px-2 py-0.5 text-[10px] font-bold uppercase">completed</span>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            {!isPast && s.status !== "completed" && (
              <BrutButton onClick={() => complete(s.id)} data-testid={`complete-${s.id}`}>
                <Check weight="bold" /> Mark completed
              </BrutButton>
            )}
            {isPast && s.status === "completed" && user.id === s.learner_id && !reviewedIds.has(s.id) && (
              <BrutButton variant="accent" onClick={() => setReviewFor(s)} data-testid={`review-${s.id}`}>
                <Star weight="bold" /> Review
              </BrutButton>
            )}
          </div>
        </div>
      </BrutCard>
    );
  };

  return (
    <div className="max-w-6xl">
      <PageTitle
        title="Sessions"
        subtitle="Schedule accepted requests, join meetings, and review teachers."
      />

      {acceptedRequests.length > 0 && (
        <BrutCard className="mb-6" color="#FBE7C6">
          <h3 className="text-xl font-black mb-3">Ready to schedule</h3>
          <div className="space-y-2">
            {acceptedRequests.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 brut-tag bg-white p-3" data-testid={`accepted-request-${r.id}`}>
                <div>
                  <strong>{r.skill}</strong> ({r.level}) · with{" "}
                  {user.id === r.teacher_id ? r.learner_username : r.teacher_username}
                </div>
                <BrutButton onClick={() => setScheduleFor(r)} data-testid={`schedule-button-${r.id}`}>
                  <Calendar weight="bold" /> Schedule
                </BrutButton>
              </div>
            ))}
          </div>
        </BrutCard>
      )}

      <h3 className="text-2xl font-black mb-3">Upcoming</h3>
      {data.upcoming.length === 0 ? (
        <BrutCard className="mb-8">
          <div className="flex flex-col items-center text-center">
            <img
              src="https://static.prod-images.emergentagent.com/jobs/831cd2ba-8eb0-4224-91a7-197005d86190/images/5e7293ad58ff6cec66d6fc3e5f7fe4679ae80a6b45cbdceb95a8a01c1461db79.png"
              alt="Empty calendar"
              className="w-40 h-40 object-contain mb-2"
            />
            <p className="text-[#404040]">No upcoming sessions yet.</p>
          </div>
        </BrutCard>
      ) : (
        <div className="space-y-3 mb-8">
          {data.upcoming.map((s) => <SessionRow key={s.id} s={s} isPast={false} />)}
        </div>
      )}

      <h3 className="text-2xl font-black mb-3">Past sessions</h3>
      {data.past.length === 0 ? (
        <BrutCard><p className="text-[#404040]">No past sessions yet.</p></BrutCard>
      ) : (
        <div className="space-y-3">
          {data.past.map((s) => <SessionRow key={s.id} s={s} isPast={true} />)}
        </div>
      )}

      {scheduleFor && (
        <ScheduleModal
          request={scheduleFor}
          onClose={() => setScheduleFor(null)}
          onScheduled={load}
        />
      )}
      {reviewFor && (
        <ReviewModal
          session={reviewFor}
          onClose={() => setReviewFor(null)}
          onDone={() => setReviewedIds((s) => new Set(s).add(reviewFor.id))}
        />
      )}
    </div>
  );
}
