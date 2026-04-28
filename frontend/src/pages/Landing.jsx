import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { BrutButton } from "../components/UI";
import { Lightning, Coins, Calendar, Star, ChatCircle, ArrowRight } from "@phosphor-icons/react";

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const features = [
    { icon: Lightning, title: "Trade skills instantly", color: "#B4F8C8", desc: "List what you teach, find what you want to learn." },
    { icon: Coins, title: "Credits, not cash", color: "#FFAEBC", desc: "Earn credits by teaching, spend them to learn. No money involved." },
    { icon: Calendar, title: "Schedule your way", color: "#FBE7C6", desc: "Pick time slots, paste your Zoom or Meet link, done." },
    { icon: ChatCircle, title: "Built-in messaging", color: "#B4F8C8", desc: "Chat with your match before and after the session." },
    { icon: Star, title: "Honest reviews", color: "#FFAEBC", desc: "Rate teachers with stars and feedback after every session." },
  ];

  return (
    <div className="min-h-screen bg-[#FDFDF9]">
      {/* Nav */}
      <header className="border-b-2 border-[#0A0A0A] bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="landing-brand">
            <div className="w-9 h-9 bg-[#B4F8C8] border-2 border-[#0A0A0A] flex items-center justify-center font-black text-lg">
              S
            </div>
            <span className="font-black text-xl tracking-tight">SkillSwap</span>
          </Link>
          <div className="flex items-center gap-3">
            {user ? (
              <BrutButton onClick={() => navigate("/dashboard")} data-testid="landing-go-dashboard">
                Open dashboard <ArrowRight weight="bold" />
              </BrutButton>
            ) : (
              <>
                <Link to="/login" className="font-semibold hidden sm:inline" data-testid="landing-login-link">
                  Log in
                </Link>
                <BrutButton as={Link} to="/register" data-testid="landing-cta-register">
                  Get started
                </BrutButton>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pt-12 lg:pt-20 pb-12">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="brut-tag inline-block px-3 py-1 text-xs font-bold uppercase tracking-wider bg-[#FBE7C6] mb-6">
              Skill exchange · Credit-based
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter leading-[1.05]">
              Teach what you know.<br />
              <span className="bg-[#B4F8C8] px-2 inline-block border-2 border-[#0A0A0A]">
                Learn what you don't.
              </span>
            </h1>
            <p className="text-[#404040] text-lg mt-6 max-w-md">
              SkillSwap is a community where everyone is both student and teacher.
              Earn credits by sharing what you're great at — spend them learning anything else.
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <BrutButton as={Link} to="/register" data-testid="hero-cta-register">
                Start swapping <ArrowRight weight="bold" />
              </BrutButton>
              <BrutButton as={Link} to="/login" variant="secondary" data-testid="hero-cta-login">
                I already have an account
              </BrutButton>
            </div>
            <div className="mt-10 flex items-center gap-4">
              <div className="flex -space-x-3">
                {["#B4F8C8", "#FFAEBC", "#FBE7C6", "#0A0A0A"].map((c, i) => (
                  <div
                    key={i}
                    className="w-10 h-10 border-2 border-[#0A0A0A] flex items-center justify-center font-bold text-sm"
                    style={{ background: c, color: c === "#0A0A0A" ? "#fff" : "#0A0A0A" }}
                  >
                    {String.fromCharCode(65 + i)}
                  </div>
                ))}
              </div>
              <p className="text-sm text-[#404040]">
                Join curious learners <br />trading skills daily
              </p>
            </div>
          </div>
          <div className="brut p-6 bg-[#FFAEBC]">
            <img
              src="https://static.prod-images.emergentagent.com/jobs/831cd2ba-8eb0-4224-91a7-197005d86190/images/b15366a1d893d03d2547d50601037256904673f2f790c51831f401df936d36cb.png"
              alt="Skill exchange illustration"
              className="w-full h-auto"
            />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-12">
        <div className="mb-10">
          <span className="label-tag text-[#404040]">How it works</span>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tighter mt-2">A simple loop. Endless skills.</h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <div key={i} className="brut p-6 brut-press" style={{ background: f.color }}>
                <div className="w-12 h-12 border-2 border-[#0A0A0A] bg-white flex items-center justify-center mb-4">
                  <Icon size={26} weight="duotone" />
                </div>
                <h3 className="text-xl font-black mb-2">{f.title}</h3>
                <p className="text-[#0A0A0A] opacity-80">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Steps */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-12">
        <div className="brut p-8 lg:p-12 bg-white">
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { n: "01", t: "List your skills", d: "Tell us what you teach and what you'd like to learn." },
              { n: "02", t: "Find a match", d: "Browse teachers by skill and level. Send a request." },
              { n: "03", t: "Meet & learn", d: "Schedule a slot, paste a meeting link, transfer credits after." },
            ].map((s) => (
              <div key={s.n}>
                <div className="text-5xl font-black mb-2 inline-block bg-[#B4F8C8] px-3 border-2 border-[#0A0A0A]">{s.n}</div>
                <h3 className="text-2xl font-black mt-4 mb-2">{s.t}</h3>
                <p className="text-[#404040]">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t-2 border-[#0A0A0A] bg-white mt-16">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-[#B4F8C8] border-2 border-[#0A0A0A] flex items-center justify-center font-black text-sm">S</div>
            <span className="font-black">SkillSwap</span>
          </div>
          <p className="text-sm text-[#404040]">Built with care · trade knowledge, not money.</p>
        </div>
      </footer>
    </div>
  );
}
