import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import DashboardClient from "./DashboardClient";

export default async function DashboardPage() {
  const cookieStore = cookies();
  const userIdRaw = cookieStore.get("userId")?.value;

  if (!userIdRaw) {
    redirect("/login");
  }

  const userId = Number(userIdRaw);
  if (!userId || Number.isNaN(userId)) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      assignments: {
        include: { project: true }
      }
    }
  });

  if (!user || !user.active) {
    redirect("/login");
  }

  const projects = user.assignments
    .map((a) => a.project)
    .filter((p) => p.active);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const entries = await prisma.timeEntry.findMany({
    where: {
      userId: user.id,
      start: {
        gte: today,
        lt: tomorrow
      }
    },
    include: { project: true },
    orderBy: { start: "asc" }
  });

  return (
    <DashboardClient
      user={{ id: user.id, name: user.name, isAdmin: user.isAdmin }}
      projects={projects.map((p) => ({ id: p.id, name: p.name, client: p.client || "" }))}
      initialEntries={entries.map((e) => ({
        id: e.id,
        projectName: e.project.name,
        start: e.start.toISOString(),
        end: e.end ? e.end.toISOString() : null
      }))}
    />
  );
}
