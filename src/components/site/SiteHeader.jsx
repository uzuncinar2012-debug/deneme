import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, Search, ShoppingBag, User, X, LayoutDashboard, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useCart } from "@/lib/useCart";
import { Button } from "@/components/ui/button";

const NAV = [
  { to: "/pazaryeri", label: "Pazaryeri" },
  { to: "/ai-kumas", label: "Yapay Zekâ" },
  { to: "/magazalar", label: "Mağazalar" },
  { to: "/hakkimizda", label: "Hakkımızda" },
  { to: "/iletisim", label: "İletişim" },
];

export default function SiteHeader() {
  const { user, isAuthenticated, isLoadingAuth, logout, navigateToLogin } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const submit = (e) => {
    e.preventDefault();
    navigate({ to: "/pazaryeri", search: { q: q || undefined } });
    setOpen(false);
  };

  const isSeller = user?.account_type === "corporate" || user?.account_type === "merchant";

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="wrap flex h-[72px] items-center gap-6">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-[19px] font-medium tracking-tight">Kumaşça</span>
            <span className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              sürdürülebilir tekstil
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-full px-3 py-2 text-[13.5px] text-foreground/70 transition-colors hover:bg-secondary/60 hover:text-foreground"
              activeProps={{ className: "bg-secondary text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <form onSubmit={submit} className="ml-auto hidden min-w-0 flex-1 max-w-xs items-center md:flex">
          <div className="flex w-full items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Kumaş ara…"
              className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1.5 md:ml-0">
          <Link
            to="/sepet"
            className="relative grid h-10 w-10 place-items-center rounded-full text-foreground/70 transition-colors hover:bg-secondary/60"
            aria-label="Sepet"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-4.5 min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[10px] font-medium text-primary-foreground">
                {count}
              </span>
            )}
          </Link>

          {isLoadingAuth ? (
            <div className="h-10 w-24 animate-pulse rounded-full bg-secondary/70" />
          ) : isAuthenticated ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Button asChild variant="ghost" size="sm" className="rounded-full">
                <Link to={isSeller ? "/panel" : "/hesabim"}>
                  <LayoutDashboard className="mr-1.5 h-4 w-4" />
                  {isSeller ? "Satıcı Paneli" : "Hesabım"}
                </Link>
              </Button>
              <Button variant="outline" size="sm" className="rounded-full" onClick={() => logout()}>
                Çıkış
              </Button>
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Button asChild variant="ghost" size="sm" className="rounded-full">
                <Link to="/login">
                  <User className="mr-1.5 h-4 w-4" /> Giriş
                </Link>
              </Button>
              <Button asChild size="sm" className="rounded-full px-4">
                <Link to="/kayit">Kayıt Ol</Link>
              </Button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="grid h-10 w-10 place-items-center rounded-full text-foreground/70 hover:bg-secondary/60 lg:hidden"
            aria-label="Menü"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border/70 bg-background lg:hidden">
          <div className="wrap space-y-1 py-4">
            <form onSubmit={submit} className="mb-3 flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2.5">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Kumaş ara…"
                className="flex-1 bg-transparent text-sm outline-none"
              />
            </form>
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-3 text-[15px] text-foreground/80 hover:bg-secondary/60"
              >
                {item.label}
              </Link>
            ))}
            <div className="hairline mt-3 pt-3">
              {isAuthenticated ? (
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="outline" className="rounded-full">
                    <Link to={isSeller ? "/panel" : "/hesabim"} onClick={() => setOpen(false)}>
                      Panelim
                    </Link>
                  </Button>
                  <Button variant="ghost" className="rounded-full" onClick={() => logout()}>
                    Çıkış
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="outline" className="rounded-full">
                    <Link to="/login" onClick={() => setOpen(false)}>
                      Giriş Yap
                    </Link>
                  </Button>
                  <Button asChild className="rounded-full">
                    <Link to="/kayit" onClick={() => setOpen(false)}>
                      Kayıt Ol
                    </Link>
                  </Button>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigateToLogin();
                }}
                className="mt-3 block w-full text-center text-xs text-muted-foreground"
              >
                Satıcı hesabınla giriş yap
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}