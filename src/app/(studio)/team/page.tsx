import { redirect } from "next/navigation";
import { TeamManager } from "@/components/TeamManager";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { teamUserSelect } from "@/lib/team";

export default async function TeamPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");

  if (currentUser.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl font-extrabold text-primary">Team Management</h1>
        <div className="glass-card mt-8 rounded-xl p-6 shadow-panel">
          <p className="font-bold">Admin access is required.</p>
          <p className="mt-2 text-sm text-muted">Ask an admin to manage internal team accounts.</p>
        </div>
      </div>
    );
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: teamUserSelect,
  });

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-4xl font-extrabold text-primary">Team Management</h1>
      <p className="mt-2 text-muted">Create admin and employee accounts for the internal creative studio.</p>
      <div className="mt-8">
        <TeamManager initialUsers={users} currentUserId={currentUser.id} />
      </div>
    </div>
  );
}
