import CmsListPage from "@/components/admin/CmsListPage";
import { ROLES, requireAdminSession, getAdminSession } from "@/lib/supabase/auth";
export default function AdminPage({ role }) {
  return <CmsListPage title="Projects" apiPath="/api/admin/projects" columns={[{ key: "slug", label: "Slug" }, { key: "title", label: "Title" }, { key: "service", label: "Service" }]} editFields={[{ key: "slug", label: "Slug" }, { key: "title", label: "Title" }, { key: "service", label: "Service slug" }, { key: "summary", label: "Summary", type: "textarea" }]} canCreate={true} canDelete={true} role={role} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  const redirect = await requireAdminSession(req, res, [ROLES.ADMIN, ROLES.EDITOR]);
  if (redirect) return redirect;
  const session = await getAdminSession(req, res);
  return { props: { role: session?.role ?? null } };
}
