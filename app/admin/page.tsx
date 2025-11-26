import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AdminClient from "./AdminClient";

export default async function AdminPage() {
  const cookieStore = cookies();
  const userIdRaw = cookieStore.get("userId")?.value;
  if (!userIdRaw) redirect("/login");
  const userId = Number(userIdRaw);
  if (!userId || Number.isNaN(userId)) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user || !user.isAdmin || !user.active) {
    redirect("/dashboard");
  }

  const startOfWeek = new Date();
  const day = startOfWeek.getDay();
  const diff = (day + 6) % 7;
  startOfWeek.setDate(startOfWeek.getDate() - diff);
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 7);

  const entries = await prisma.timeEntry.findMany({
    where: {
      start: {
        gte: startOfWeek,
        lt: endOfWeek
      }
    },
    include: {
      user: true,
      project: true
    },
    orderBy: [
      { userId: "asc" },
      { projectId: "asc" },
      { start: "asc" }
    ]
  });

  const summaryMap = new Map<string, { userName: string; projectName: string; totalMs: number }>();

  for (const e of entries) {
    if (!e.end) continue;
    const ms = e.end.getTime() - e.start.getTime();
    const key = `${e.userId}-${e.projectId}`;
    const existing = summaryMap.get(key);
    if (existing) {
      existing.totalMs += ms;
    } else {
      summaryMap.set(key, {
        userName: e.user.name,
        projectName: e.project.name,
        totalMs: ms
      });
    }
  }

  const summary = Array.from(summaryMap.values());

  const projects = await prisma.project.findMany({
    orderBy: { name: "asc" }
  });

  const users = await prisma.user.findMany({
    orderBy: { name: "asc" }
  });

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Admin view</h1>
        <p className="text-sm text-slate-600">
          Weekly hours, projects and users.
        </p>
      </header>

      <AdminClient
        summary={summary}
        projects={projects.map((p) => ({
          id: p.id,
          name: p.name,
          client: p.client,
          active: p.active
        }))}
        users={users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          isAdmin: u.isAdmin,
          active: u.active
        }))}
      />
    </div>
  );
}
