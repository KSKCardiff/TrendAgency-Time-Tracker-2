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

  const currentUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!currentUser || !currentUser.isAdmin || !currentUser.active) {
    return NextResponse.json({ message: "Not allowed" }, { status: 403 });
  }

  const { name, email, password, isAdmin } = await req.json();

  if (!name || typeof name !== "string") {
    return NextResponse.json({ message: "name required" }, { status: 400 });
  }
  if (!email || typeof email !== "string") {
    return NextResponse.json({ message: "email required" }, { status: 400 });
  }
  if (!password || typeof password !== "string") {
    return NextResponse.json({ message: "password required" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({
    where: { email }
  });
  if (existing) {
    return NextResponse.json({ message: "User with this email already exists" }, { status: 400 });
  }

  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: email.trim(),
      password: password.trim(),
      isAdmin: !!isAdmin,
      active: true
    }
  });

  const projects = await prisma.project.findMany({
    where: { active: true }
  });
  if (projects.length > 0) {
    await prisma.userProject.createMany({
      data: projects.map((p) => ({
        userId: user.id,
        projectId: p.id
      })),
      skipDuplicates: true
    });
  }

  return NextResponse.json({
    id: user.id,
    name: user.name,
    email: user.email,
    isAdmin: user.isAdmin,
    active: user.active
  });
}
