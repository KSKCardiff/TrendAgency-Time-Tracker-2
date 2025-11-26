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

  const { userId: targetUserId } = await req.json();
  if (!targetUserId) {
    return NextResponse.json({ message: "userId required" }, { status: 400 });
  }

  if (targetUserId === currentUser.id) {
    return NextResponse.json({ message: "You cannot deactivate yourself" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: targetUserId }
  });
  if (!user) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { active: !user.active }
  });

  return NextResponse.json({
    id: updated.id,
    name: updated.name,
    email: updated.email,
    isAdmin: updated.isAdmin,
    active: updated.active
  });
}
