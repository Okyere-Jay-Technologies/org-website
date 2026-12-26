/** GET /api/admin/bookings (contacts.view): calls booked through Cal.com, newest first. */
import { requireApiPermission } from "@/lib/supabase/auth";
import { bookings } from "@/lib/supabase/cms";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const session = await requireApiPermission(req, res, "contacts.view");
  if (!session) return;
  const { data, error } = await bookings.list();
  if (error) return res.status(500).json({ error: error.message });
  return res.json(data ?? []);
}
