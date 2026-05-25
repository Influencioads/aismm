import { prisma } from "@/lib/prisma";
import { GoogleDisplayGenerator } from "@/components/GoogleDisplayGenerator";

export default async function GoogleDisplayPage() {
  const clients = await prisma.client.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="mx-auto max-w-[1440px]">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold text-primary">Google Display Ad Generator</h1>
        <p className="mt-2 max-w-3xl text-muted">
          Generate 20 exact-size Google Display ad assets from one campaign brief, with strategic angles, responsive ad copy, and policy-safe creative direction.
        </p>
      </div>
      <GoogleDisplayGenerator clients={clients} />
    </div>
  );
}
