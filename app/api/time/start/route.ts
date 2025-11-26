import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const cookieStore = cookies();
  const userIdRaw = cookieStore.get("userId")?.value;

  if (!userIdRaw) {
    return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
  }

  const userId = Number(userIdRaw);
  if (!userId || Number.isNaN(userId)) {
    return NextResponse.json({ message: "Invalid user" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.active) {
    return NextResponse.json({ message: "User inactive" }, { status: 403 });
  }

  const { projectId } = await req.json();
  if (!projectId) {
    return NextResponse.json({ message: "projectId required" }, { status: 400 });
  }

  const existing = await prisma.timeEntry.findFirst({
    where: { userId, end: null }
  });

  if (existing) {
    return NextResponse.json({ message: "You already have a running entry" }, { status: 400 });
  }

  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project || !project.active) {
    return NextResponse.json({ message: "Project not found or inactive" }, { status: 404 });
  }

  const entry = await prisma.timeEntry.create({
    data: {
      userId,
      projectId,
      start: new Date()
    },
    include: {
      project: true
    }
  });

  return NextResponse.json({
    id: entry.id,
    projectName: entry.project.name,
    start: entry.start.toISOString()
  });
}
