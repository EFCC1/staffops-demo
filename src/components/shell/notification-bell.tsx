import "server-only";
import { createClient } from "@/lib/supabase/server";
import { formatDayMonth, formatTime } from "@/lib/format";
import { NotificationMenu, type BellItem } from "./notification-menu";

const SHOWN = 15;

/** Loads the signed-in person's in-app notifications on the server, then hands them to the dropdown. */
export async function NotificationBell({ userId }: { userId: string }) {
  const supabase = await createClient();
  const [{ data: rows }, { count }] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, subject, body, link_path, read_at, created_at")
      .eq("recipient_profile_id", userId)
      .eq("channel", "in_app")
      .order("created_at", { ascending: false })
      .limit(SHOWN),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_profile_id", userId)
      .eq("channel", "in_app")
      .is("read_at", null),
  ]);

  const items: BellItem[] = (rows ?? []).map((n) => ({
    id: n.id,
    subject: n.subject,
    body: n.body,
    href: n.link_path,
    unread: n.read_at === null,
    when: `${formatDayMonth(n.created_at)}, ${formatTime(n.created_at)}`,
  }));

  return <NotificationMenu items={items} unread={count ?? 0} />;
}
