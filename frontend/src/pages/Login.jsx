import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { BrutButton } from "../components/UI";
import { formatApiError } from "../lib/api";
import { toast } from "sonner";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(email, password);
      toast.success("Welcome back!");
      navigate("/dashboard");
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FDFDF9] p-6">
      <div className="brut bg-white w-full max-w-md p-8">
        <Link to="/" className="flex items-center gap-2 mb-8" data-testid="login-brand">
          <div className="w-9 h-9 bg-[#B4F8C8] border-2 border-[#0A0A0A] flex items-center justify-center font-black">S</div>
          <span className="font-black text-xl tracking-tight">SkillSwap</span>
        </Link>
        <h1 className="text-3xl font-black tracking-tighter mb-2">Welcome back</h1>
        <p className="text-[#404040] mb-6">Log in to keep swapping skills.</p>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label-tag mb-1.5 block">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="brut-input w-full"
              placeholder="you@email.com"
              data-testid="login-email-input"
            />
          </div>
          <div>
            <label className="label-tag mb-1.5 block">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="brut-input w-full"
              placeholder="••••••••"
              data-testid="login-password-input"
            />
          </div>
          <BrutButton type="submit" disabled={busy} className="w-full" data-testid="login-submit-button">
            {busy ? "Logging in…" : "Log in"}
          </BrutButton>
        </form>
        <p className="mt-6 text-sm text-[#404040]">
          Don't have an account?{" "}
          <Link to="/register" className="font-bold underline" data-testid="login-to-register-link">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
