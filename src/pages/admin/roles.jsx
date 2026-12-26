import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
export default function AdminPage({ role, permissions }) {
  return <CmsListPage title="Job listings" apiPath="/api/admin/roles" columns={[{ key: "title", label: "Title" }, { key: "dept", label: "Dept" }, { key: "location", label: "Location" }]} editFields={[{ key: "slug", label: "Slug" }, { key: "title", label: "Title" }, { key: "dept", label: "Department" }, { key: "type", label: "Type" }, { key: "location", label: "Location" }, { key: "summary", label: "Summary", type: "textarea" }]} canCreate={true} canDelete={true} role={role} permissions={permissions} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "jobs.view");
}
