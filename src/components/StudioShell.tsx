import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  CalendarClock,
  BrainCircuit,
  Images,
  History,
  ImagePlus,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Settings,
  Sparkles,
  MonitorSmartphone,
  Users,
  UserCog,
  Layers,
  Wand2,
} from "lucide-react";
import { getCurrentUser } from "@/lib/session";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/generate", label: "Generate Creative", icon: Sparkles },
  { href: "/idea-to-image", label: "Idea to Image", icon: Lightbulb },
  { href: "/ideas-to-creatives", label: "Ideas to Creatives", icon: Wand2 },
  { href: "/campaigns", label: "Campaign Planner", icon: CalendarDays },
  { href: "/smm-agent", label: "AI SMM Agent", icon: CalendarClock },
  { href: "/google-display", label: "Google Display", icon: MonitorSmartphone },
  { href: "/carousel", label: "AI Carousel", icon: Layers },
  { href: "/creative-learning", label: "Creative Learning", icon: BrainCircuit },
  { href: "/assets", label: "Asset Library", icon: Images },
  { href: "/history", label: "History", icon: History },
  { href: "/team", label: "Team", icon: UserCog, adminOnly: true },
  { href: "/settings", label: "Settings", icon: Settings },
];

export async function StudioShell({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-surface text-ink">
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-[280px] flex-col border-r border-line bg-black/55 px-4 py-6 shadow-panel backdrop-blur-xl lg:flex">
        <div className="mb-10 px-2">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg gold-gradient text-white shadow-glow">
              <Sparkles size={20} />
            </div>
            <div>
              <h1 className="whitespace-nowrap text-sm font-extrabold leading-tight text-primary">Influencio AI SMM Tool</h1>
              <p className="text-xs font-semibold text-muted">Social Media Studio</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {nav.filter((item) => !("adminOnly" in item) || user.role === "ADMIN").map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-muted transition hover:bg-primary/5 hover:text-primary"
            >
              <item.icon size={19} />
              {item.label}
            </Link>
          ))}
        </nav>

        <Link href="/generate" className="btn-primary mb-4">
          <ImagePlus size={18} />
          New Generation
        </Link>
        <form action="/api/auth/logout" method="post">
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:bg-primary/5 hover:text-primary">
            <LogOut size={18} />
            Sign out
          </button>
        </form>
      </aside>

      <header className="sticky top-0 z-30 border-b border-line bg-black/45 px-4 py-4 backdrop-blur-xl lg:ml-[280px] lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-muted">Internal Workspace</p>
            <p className="font-semibold text-ink">Signed in as {user.name}</p>
          </div>
          <div className="hidden items-center gap-3 rounded-full border border-line bg-surface-low px-4 py-2 text-sm text-muted md:flex">
            <BarChart3 size={17} />
            Monthly usage and cost tracking enabled
          </div>
        </div>
      </header>

      <main className="px-4 py-6 lg:ml-[280px] lg:px-8">{children}</main>
    </div>
  );
}
