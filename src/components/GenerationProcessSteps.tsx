import { CheckCircle2, FileInput, ImageIcon, MessageSquareText, Wand2 } from "lucide-react";

type StepStatus = "idle" | "active" | "done";

const steps = [
  { label: "Inputs received", icon: FileInput },
  { label: "AI writing copy", icon: MessageSquareText },
  { label: "GPT writing prompt", icon: Wand2 },
  { label: "Image generation", icon: ImageIcon },
  { label: "Download ready", icon: CheckCircle2 },
];

export function GenerationProcessSteps({ currentStep = 0, complete = false }: { currentStep?: number; complete?: boolean }) {
  function statusFor(index: number): StepStatus {
    if (complete || index < currentStep) return "done";
    if (index === currentStep) return "active";
    return "idle";
  }

  return (
    <div className="grid gap-2 rounded-lg border border-line bg-surface-low p-3 sm:grid-cols-5">
      {steps.map((step, index) => {
        const Icon = step.icon;
        const status = statusFor(index);
        return (
          <div
            key={step.label}
            className={`flex items-center gap-2 rounded-md px-2 py-2 text-xs font-bold ${
              status === "done"
                ? "bg-emerald-500/10 text-emerald-300"
                : status === "active"
                  ? "bg-primary/15 text-primary"
                  : "bg-black/20 text-muted"
            }`}
          >
            <Icon size={15} />
            <span>{index + 1}. {step.label}</span>
          </div>
        );
      })}
    </div>
  );
}
