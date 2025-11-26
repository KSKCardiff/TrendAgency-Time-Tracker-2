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
  if (!user || !user.isAdmin || !user.active) {
    return NextResponse.json({ message: "Not allowed" }, { status: 403 });
  }

  const { name, client } = await req.json();
  if (!name || typeof name !== "string") {
    return NextResponse.json({ message: "name required" }, { status: 400 });
  }

  const project = await prisma.project.create({
    data: {
      name: name.trim(),
      client: client && typeof client === "string" ? client.trim() : null,
      active: true
    }
  });

  const users = await prisma.user.findMany({
    where: { active: true }
  });
  if (users.length > 0) {
    await prisma.userProject.createMany({
      data: users.map((u) => ({
        userId: u.id,
        projectId: project.id
      })),
      skipDuplicates: true
    });
  }

  return NextResponse.json({
    id: project.id,
    name: project.name,
    client: project.client,
    active: project.active
  });
}
