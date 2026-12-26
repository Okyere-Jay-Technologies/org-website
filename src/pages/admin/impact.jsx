import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
export default function AdminPage({ role, permissions }) {
  return <CmsListPage title="Impact figures" apiPath="/api/admin/impact" columns={[{ key: "label", label: "Label" }, { key: "value", label: "Value" }]} editFields={[{ key: "label", label: "Label" }, { key: "value", label: "Value" }, { key: "note", label: "Note" }]} canCreate={true} canDelete={true} role={role} permissions={permissions} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "content.view");
}
