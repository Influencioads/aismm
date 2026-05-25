import { CheckCircle2, Database, HardDrive, KeyRound } from "lucide-react";

export default function SettingsPage() {
  const settings = [
    { label: "OpenAI API", value: process.env.OPENAI_API_KEY ? "Configured" : "Missing", icon: KeyRound },
    { label: "Database", value: process.env.DATABASE_URL ? "PostgreSQL URL configured" : "Missing DATABASE_URL", icon: Database },
    { label: "Storage", value: process.env.STORAGE_TYPE || "local", icon: HardDrive },
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-4xl font-extrabold text-primary">Settings</h1>
      <p className="mt-2 text-muted">Internal deployment configuration. S3/R2 can be added behind the storage adapter later.</p>

      <div className="mt-8 space-y-4">
        {settings.map((item) => (
          <div key={item.label} className="glass-card flex items-center gap-4 rounded-xl p-5 shadow-panel">
            <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/10 text-primary"><item.icon size={21} /></div>
            <div className="flex-1">
              <p className="font-bold">{item.label}</p>
              <p className="text-sm text-muted">{item.value}</p>
            </div>
            <CheckCircle2 className="text-primary" />
          </div>
        ))}
      </div>
    </div>
  );
}
