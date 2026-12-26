/**
 * Admin settings: user management (admin-only).
 * Shows all users and allows role changes via the Supabase admin client.
 */
import AdminLayout from "@/components/admin/AdminLayout";
import { ROLES, requireAdminSession, getAdminSession } from "@/lib/supabase/auth";
import { useState } from "react";

export default function AdminSettings({ role }) {
  const [info] = useState("User management requires direct Supabase access. Use the Supabase dashboard to invite users and set their role in user_metadata: { role: 'admin' | 'editor' | 'hr' }.");
  return (
    <AdminLayout role={role}>
      <div className="ojt-cms">
        <h1 className="ojt-admin-h1">Settings</h1>
        <div className="ojt-cms-notice">
          <p>{info}</p>
          <p>Roles: <strong>admin</strong> (full access), <strong>editor</strong> (content), <strong>hr</strong> (careers and applications).</p>
        </div>
      </div>
    </AdminLayout>
  );
}
AdminSettings.layout = "none";
export async function getServerSideProps({ req, res }) {
  const redirect = await requireAdminSession(req, res, [ROLES.ADMIN]);
  if (redirect) return redirect;
  const session = await getAdminSession(req, res);
  return { props: { role: session?.role ?? null } };
}
