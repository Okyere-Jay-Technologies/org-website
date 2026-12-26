import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
export default function AdminPage({ role, permissions }) {
  return <CmsListPage title="Partners" apiPath="/api/admin/partners" columns={[{ key: "name", label: "Name" }, { key: "type", label: "Type" }]} editFields={[{ key: "name", label: "Name" }, { key: "type", label: "Type", type: "select", options: ["partner", "client"] }, { key: "website", label: "Website" }]} canCreate={true} canDelete={true} role={role} permissions={permissions} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "content.view");
}
