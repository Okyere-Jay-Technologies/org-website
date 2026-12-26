import CmsListPage from "@/components/admin/CmsListPage";
import { ROLES, requireAdminSession, getAdminSession } from "@/lib/supabase/auth";
export default function AdminPage({ role }) {
  return <CmsListPage title="Applications" apiPath="/api/admin/applications" columns={[{ key: "name", label: "Name" }, { key: "email", label: "Email" }, { key: "role", label: "Role" }, { key: "status", label: "Status" }]} editFields={[{ key: "status", label: "Status" }]} canCreate={false} canDelete={true} role={role} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  const redirect = await requireAdminSession(req, res, [ROLES.ADMIN, ROLES.HR]);
  if (redirect) return redirect;
  const session = await getAdminSession(req, res);
  return { props: { role: session?.role ?? null } };
}
