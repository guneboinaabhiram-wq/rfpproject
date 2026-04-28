import { Star, StarHalf } from "@phosphor-icons/react";

export function Stars({ value = 0, size = 16 }) {
  const v = Math.round(value * 2) / 2;
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => {
        if (v >= i) return <Star key={i} size={size} weight="fill" color="#0A0A0A" />;
        if (v >= i - 0.5) return <StarHalf key={i} size={size} weight="fill" color="#0A0A0A" />;
        return <Star key={i} size={size} weight="regular" color="#0A0A0A" />;
      })}
    </div>
  );
}

export function PageTitle({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
      <div>
        <div className="label-tag text-[#404040] mb-2">SkillSwap</div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tighter">{title}</h1>
        {subtitle && <p className="text-[#404040] mt-2 max-w-xl">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function BrutButton({ children, variant = "primary", className = "", as: Tag = "button", ...rest }) {
  const styles = {
    primary: "bg-[#B4F8C8] text-[#0A0A0A]",
    secondary: "bg-white text-[#0A0A0A]",
    danger: "bg-[#FFAEBC] text-[#0A0A0A]",
    accent: "bg-[#FBE7C6] text-[#0A0A0A]",
    dark: "bg-[#0A0A0A] text-white",
  };
  return (
    <Tag
      {...rest}
      className={`inline-flex items-center justify-center gap-2 px-5 h-11 border-2 border-[#0A0A0A] shadow-[4px_4px_0px_0px_#0A0A0A] font-bold brut-press disabled:opacity-50 disabled:cursor-not-allowed ${styles[variant]} ${className}`}
    >
      {children}
    </Tag>
  );
}

export function BrutCard({ children, className = "", color = "#FFFFFF", ...rest }) {
  return (
    <div
      {...rest}
      className={`brut p-6 ${className}`}
      style={{ background: color, ...(rest.style || {}) }}
    >
      {children}
    </div>
  );
}

export function SkillBadge({ skill, color = "#FBE7C6" }) {
  return (
    <span
      className="brut-tag px-2.5 py-1 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
      style={{ background: color }}
    >
      {skill.name}
      <span className="text-[10px] opacity-70">· {skill.level}</span>
    </span>
  );
}

export function EmptyState({ image, title, description, action }) {
  return (
    <div className="brut p-10 flex flex-col items-center text-center">
      {image && <img src={image} alt={title} className="w-48 h-48 object-contain mb-4" />}
      <h3 className="text-2xl font-black mb-2">{title}</h3>
      <p className="text-[#404040] max-w-sm">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
