import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { BrutButton } from "../components/UI";
import { formatApiError } from "../lib/api";
import { toast } from "sonner";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setBusy(true);
    try {
      await register(username, email, password);
      toast.success("Welcome to SkillSwap!");
      navigate("/settings");
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FDFDF9] p-6">
      <div className="brut bg-white w-full max-w-md p-8">
        <Link to="/" className="flex items-center gap-2 mb-8" data-testid="register-brand">
          <div className="w-9 h-9 bg-[#B4F8C8] border-2 border-[#0A0A0A] flex items-center justify-center font-black">S</div>
          <span className="font-black text-xl tracking-tight">SkillSwap</span>
        </Link>
        <h1 className="text-3xl font-black tracking-tighter mb-2">Create your account</h1>
        <p className="text-[#404040] mb-6">Get 5 free credits to start learning.</p>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label-tag mb-1.5 block">Username</label>
            <input
              required
              minLength={3}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="brut-input w-full"
              placeholder="curious_learner"
              data-testid="register-username-input"
            />
          </div>
          <div>
            <label className="label-tag mb-1.5 block">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="brut-input w-full"
              placeholder="you@email.com"
              data-testid="register-email-input"
            />
          </div>
          <div>
            <label className="label-tag mb-1.5 block">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="brut-input w-full"
              placeholder="At least 6 characters"
              data-testid="register-password-input"
            />
          </div>
          <BrutButton type="submit" disabled={busy} className="w-full" data-testid="register-submit-button">
            {busy ? "Creating account…" : "Create account"}
          </BrutButton>
        </form>
        <p className="mt-6 text-sm text-[#404040]">
          Already a member?{" "}
          <Link to="/login" className="font-bold underline" data-testid="register-to-login-link">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
