import { vapidKeys } from "@/lib/server/push";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { publicKey } = await vapidKeys();
    return Response.json({ publicKey });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
