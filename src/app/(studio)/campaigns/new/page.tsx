import { CampaignPlannerForm } from "@/components/CampaignPlannerForm";
import { prisma } from "@/lib/prisma";

export default async function NewCampaignPage() {
  const clients = await prisma.client.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold text-primary">New Campaign or Organic Calendar</h1>
        <p className="mt-2 text-muted">Enter one brief, review the generated calendar, edit rows, then generate creatives in bulk.</p>
      </div>
      <CampaignPlannerForm clients={clients} />
    </div>
  );
}
