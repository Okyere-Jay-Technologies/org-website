import CmsListPage from "@/components/admin/CmsListPage";
import { ROLES, requireAdminSession, getAdminSession } from "@/lib/supabase/auth";
export default function AdminPage({ role }) {
  return <CmsListPage title="Open roles" apiPath="/api/admin/roles" columns={[{ key: "title", label: "Title" }, { key: "dept", label: "Dept" }]} editFields={[{ key: "slug", label: "Slug" }, { key: "title", label: "Title" }, { key: "dept", label: "Department" }, { key: "type", label: "Type" }, { key: "location", label: "Location" }, { key: "summary", label: "Summary", type: "textarea" }]} canCreate={true} canDelete={true} role={role} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  const redirect = await requireAdminSession(req, res, [ROLES.ADMIN, ROLES.HR]);
  if (redirect) return redirect;
  const session = await getAdminSession(req, res);
  return { props: { role: session?.role ?? null } };
}
