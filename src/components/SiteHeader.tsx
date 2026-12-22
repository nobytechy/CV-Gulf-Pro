import { useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Menu, X } from "lucide-react";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { useLocale, type Locale } from "../lib/i18n";
import { legalDisclaimer } from "../lib/uae-guide";
import { useAuth } from "../lib/session";

const primaryLinks = [
  { to: "/builder", label: "CV Builder" },
  { to: "/jobs", label: "Live UAE Jobs" },
  { to: "/salary-guide", label: "Salary Guide" },
  { to: "/mock-interview", label: "Mock Interview" },
];

const toolLinks = [
  { to: "/cover-letter", label: "Cover Letter" },
  { to: "/resignation-letter", label: "Resignation Letter" },
  { to: "/uae-guide", label: "UAE Relocation Guide" },
  { to: "/toolkit", label: "Free Job Toolkit" },
  { to: "/applications", label: "My Applications" },
  { to: "/faq", label: "FAQ" },
  { to: "/support", label: "Support" },
];

const allMobileLinks = [...primaryLinks, ...toolLinks];

export function SiteHeader({ children }: { children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { locale, setLocale } = useLocale();
  const auth = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const toolActive = toolLinks.some((item) => pathname === item.to);

  const account = auth.user ? (
    <div className="flex flex-wrap items-center gap-2">
      <Link to="/dashboard" className="max-w-36 truncate text-xs font-semibold text-navy-900 hover:text-gold-700" onClick={() => setOpen(false)}>{auth.user.name}</Link>
      {auth.user.unlocked && <span className="rounded-full bg-gold-600/20 px-2 py-0.5 text-[10px] font-semibold text-gold-700">Lifetime</span>}
      <button type="button" className="text-xs font-semibold text-muted-foreground hover:text-navy-900" onClick={() => void auth.logout()}>Sign out</button>
    </div>
  ) : (
    <div className="flex items-center gap-3 text-xs font-semibold">
      <Link to="/login" className="text-navy-900 hover:text-gold-700" onClick={() => setOpen(false)}>Log in</Link>
      <Link to="/signup" className="rounded-full bg-navy-900 px-3.5 py-1.5 text-sand-50 hover:bg-navy-900/90" onClick={() => setOpen(false)}>Sign up</Link>
    </div>
  );

  return (
    <nav className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-md no-print">
      <div className="mx-auto flex min-h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5 text-base font-semibold tracking-tight text-navy-900 sm:text-lg">
          <span className="grid size-6 place-items-center rounded-sm bg-navy-900">
            <span className="size-2 rounded-full bg-gold-600" />
          </span>
          CV Gulf Pro
        </Link>

        <div className="hidden items-center gap-6 text-sm font-medium whitespace-nowrap text-muted-foreground lg:flex">
          {auth.user && (
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${isActive ? "bg-navy-900 text-sand-50" : "bg-gold-600 text-navy-950 hover:bg-gold-600/90"}`
              }
            >
              Dashboard
            </NavLink>
          )}
          {primaryLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `py-2 transition-colors duration-200 hover:text-gold-700 ${isActive ? "font-semibold text-navy-900" : ""}`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={`inline-flex items-center gap-1 py-2 text-sm font-medium transition-colors hover:text-gold-700 ${toolActive ? "font-semibold text-navy-900" : "text-muted-foreground"}`}
              >
                Career Tools
                <ChevronDown className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {toolLinks.map((item) => (
                <DropdownMenuItem key={item.to} onSelect={() => navigate(item.to)}>
                  {item.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden sm:block">{account}</div>
          <div role="group" aria-label="Interface language" className="flex rounded-full bg-sand-100 p-0.5 text-xs">
            {(["en", "ar"] as Locale[]).map((item) => (
              <button key={item} type="button" aria-pressed={locale === item} className={`rounded-full px-2 py-1 ${locale === item ? "bg-white font-semibold" : ""}`} onClick={() => setLocale(item)}>
                {item === "en" ? "EN" : "ع"}
              </button>
            ))}
          </div>
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      {open && (
        <div className="flex flex-col gap-3 border-t border-border bg-background px-6 py-5 text-sm lg:hidden">
          {auth.user && (
            <NavLink to="/dashboard" onClick={() => setOpen(false)} className="w-fit rounded-full bg-gold-600 px-3 py-1.5 text-xs font-semibold text-navy-950">
              Dashboard
            </NavLink>
          )}
          {allMobileLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `py-1 transition-colors hover:text-gold-700 ${isActive ? "font-semibold text-navy-900" : "text-muted-foreground"}`}
            >
              {item.label}
            </NavLink>
          ))}
          <div className="border-t border-border pt-3">{account}</div>
        </div>
      )}

      {children && (
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 sm:px-6">
          {children}
        </div>
      )}
    </nav>
  );
}

export function SiteFooter() {
  const { pathname } = useLocation();
  const showDisclaimer = pathname !== "/uae-guide" && pathname !== "/salary-guide" && pathname !== "/insights";
  return (
    <footer className="border-t border-navy-900/10 bg-sand-50 py-12 text-navy-900">
      <div className="mx-auto grid max-w-7xl gap-8 px-6 md:grid-cols-[1.2fr_1fr_1fr]">
        <div className="space-y-3">
          <Link to="/" className="inline-flex items-center gap-2.5 text-base font-semibold tracking-tight">
            <span className="grid size-6 place-items-center rounded-sm bg-navy-900">
              <span className="size-2 rounded-full bg-gold-600" />
            </span>
            <span>CV Gulf Pro</span>
          </Link>
          <p className="max-w-xs text-xs leading-relaxed text-navy-900/65">
            UAE-ready CV builder, live UAE job search, 25-sector salary benchmarks, and career tools — 49 AED once-off Lifetime Access.
          </p>
          <p className="text-[11px] font-medium tracking-wide text-navy-900/45 uppercase">© 2026 CV Gulf Pro. All rights reserved.</p>
        </div>

        <div>
          <p className="text-[11px] font-bold tracking-widest text-gold-700 uppercase">Platform</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-medium text-navy-900/70">
            {primaryLinks.map((item) => (
              <li key={item.to}><Link to={item.to} className="hover:text-navy-900">{item.label}</Link></li>
            ))}
            <li><Link to="/cover-letter" className="hover:text-navy-900">Cover Letter</Link></li>
            <li><Link to="/resignation-letter" className="hover:text-navy-900">Resignation</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-[11px] font-bold tracking-widest text-gold-700 uppercase">Resources &amp; Support</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-medium text-navy-900/70">
            <li><Link to="/uae-guide" className="hover:text-navy-900">UAE Relocation Guide</Link></li>
            <li><Link to="/toolkit" className="hover:text-navy-900">Free Job Toolkit</Link></li>
            <li><Link to="/applications" className="hover:text-navy-900">My Applications</Link></li>
            <li><Link to="/faq" className="hover:text-navy-900">FAQ</Link></li>
            <li><Link to="/support" className="hover:text-navy-900">Support</Link></li>
            <li><a href="mailto:support@cvgulfpro.com" className="hover:text-navy-900">support@cvgulfpro.com</a></li>
          </ul>
        </div>
      </div>
      {showDisclaimer && <p className="mx-auto mt-8 max-w-5xl border-t border-navy-900/5 px-6 pt-6 text-center text-[11px] leading-relaxed text-navy-900/50">{legalDisclaimer}</p>}
    </footer>
  );
}

export function PhotoBanner({ image, title, lede }: { image: string; title: string; lede: string }) {
  return (
    <header className="relative isolate overflow-hidden bg-navy-950 text-sand-50">
      <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-navy-950/70 to-navy-950" />
      <div className="relative mx-auto max-w-6xl px-6 py-16">
        <h1 className="font-display text-4xl font-medium lg:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-sand-50/80">{lede}</p>
      </div>
    </header>
  );
}
