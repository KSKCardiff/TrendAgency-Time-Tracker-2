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

  const { entryId } = await req.json();
  if (!entryId) {
    return NextResponse.json({ message: "entryId required" }, { status: 400 });
  }

  const entry = await prisma.timeEntry.findUnique({
    where: { id: entryId }
  });

  if (!entry || entry.userId !== userId) {
    return NextResponse.json({ message: "Entry not found" }, { status: 404 });
  }

  if (entry.end) {
    return NextResponse.json({ message: "Entry already stopped" }, { status: 400 });
  }

  const updated = await prisma.timeEntry.update({
    where: { id: entry.id },
    data: { end: new Date() }
  });

  return NextResponse.json({
    id: updated.id,
    end: updated.end?.toISOString()
  });
}
