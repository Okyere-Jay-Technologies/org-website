import CmsListPage from "@/components/admin/CmsListPage";
import { ROLES, requireAdminSession, getAdminSession } from "@/lib/supabase/auth";
export default function AdminPage({ role }) {
  return <CmsListPage title="Services" apiPath="/api/admin/services" columns={[{ key: "slug", label: "Slug" }, { key: "title", label: "Title" }]} editFields={[{ key: "title", label: "Title" }, { key: "summary", label: "Summary", type: "textarea" }, { key: "intro", label: "Intro", type: "textarea" }]} canCreate={false} canDelete={false} role={role} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  const redirect = await requireAdminSession(req, res, [ROLES.ADMIN, ROLES.EDITOR]);
  if (redirect) return redirect;
  const session = await getAdminSession(req, res);
  return { props: { role: session?.role ?? null } };
}
