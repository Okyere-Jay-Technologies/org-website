import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
export default function AdminPage({ role, permissions }) {
  return <CmsListPage title="Team" apiPath="/api/admin/team" columns={[{ key: "name", label: "Name" }, { key: "role", label: "Role" }]} editFields={[{ key: "name", label: "Name" }, { key: "role", label: "Role" }, { key: "bio", label: "Bio", type: "textarea" }]} canCreate={false} canDelete={false} role={role} permissions={permissions} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "content.view");
}
