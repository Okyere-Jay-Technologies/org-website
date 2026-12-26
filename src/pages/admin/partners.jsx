import CmsListPage from "@/components/admin/CmsListPage";
import { ROLES, requireAdminSession, getAdminSession } from "@/lib/supabase/auth";
export default function AdminPage({ role }) {
  return <CmsListPage title="Partners" apiPath="/api/admin/partners" columns={[{ key: "name", label: "Name" }, { key: "type", label: "Type" }]} editFields={[{ key: "name", label: "Name" }, { key: "type", label: "Type (partner/client)" }, { key: "website", label: "Website" }]} canCreate={true} canDelete={true} role={role} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  const redirect = await requireAdminSession(req, res, [ROLES.ADMIN, ROLES.EDITOR]);
  if (redirect) return redirect;
  const session = await getAdminSession(req, res);
  return { props: { role: session?.role ?? null } };
}
