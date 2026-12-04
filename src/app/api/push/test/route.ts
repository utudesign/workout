import { auth } from "@clerk/nextjs/server";
import { sendTo, serviceDb, todayMessage } from "@/lib/server/push";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Please log in." }, { status: 401 });
  const db = serviceDb();
  const msg = (await todayMessage(db, userId)) ?? "Today is a rest day. Stretch and take a walk.";
  const sent = await sendTo(db, userId, `Test: ${msg}`, new URL(req.url).origin);
  return Response.json({ sent });
}
