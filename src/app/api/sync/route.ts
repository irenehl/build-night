import { revalidatePath } from "next/cache";
import { clearFeedCache } from "@/lib/feeds";
import { discordConfigured, syncDiscord, syncX, xConfigured } from "@/lib/social-sync";

/**
 * Endpoint para un cron (Vercel Cron, GitHub Actions, crontab…):
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://tu-sitio/api/sync
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  clearFeedCache();
  const result = {
    discord: discordConfigured() ? await syncDiscord() : "no configurado",
    x: xConfigured() ? await syncX() : "no configurado",
  };
  revalidatePath("/");
  return Response.json(result);
}
