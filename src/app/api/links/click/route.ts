import { clientIp, sameOrigin, withinLimits } from "@/lib/rateLimit";
import { createServiceClient } from "@/lib/supabase/service";

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Adds one to a link's total. The visitor has already moved on, so the answer is always empty. */
export async function POST(request: Request) {
  const id = (await request.text()).slice(0, 64);
  const done = new Response(null, { status: 204 });
  if (!sameOrigin(request) || !ID.test(id)) return done;
  if (!(await withinLimits([{ name: "link-hour", id: clientIp(request.headers), max: 60, windowSeconds: 3600 }]))) return done;
  const { error } = await createServiceClient().rpc("count_link_click", { p_id: id });
  if (error) console.error("[links] click not counted", error.message);
  return done;
}
