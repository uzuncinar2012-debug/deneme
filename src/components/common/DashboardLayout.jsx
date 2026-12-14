import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";

export default function DashboardLayout({ nav = [], active = "", title, subtitle, actions, children, aside }) {
  return (
    <div className="wrap py-10">
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="rounded-[22px] border border-border/70 bg-card p-4">
            <Link to="/" className="mb-4 flex items-center gap-2 px-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span className="font-display text-[16px]">Kumaşça</span>
            </Link>
            <nav className="space-y-0.5">
              {nav.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] transition-colors ${
                    active === item.to
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground/75 hover:bg-secondary/60 hover:text-foreground"
                  }`}
                >
                  {item.icon && <item.icon className="h-4 w-4 shrink-0" />}
                  <span className="truncate">{item.label}</span>
                </Link>
              ))}
            </nav>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-[30px] leading-tight sm:text-[36px]">{title}</h1>
              {subtitle && <p className="mt-1.5 text-[13px] text-muted-foreground">{subtitle}</p>}
            </div>
            {actions}
          </div>
          <div className={`mt-7 ${aside ? "grid gap-6 xl:grid-cols-[1fr_320px]" : ""}`}>
            <div className="min-w-0 space-y-6">{children}</div>
            {aside && <div className="space-y-4">{aside}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}