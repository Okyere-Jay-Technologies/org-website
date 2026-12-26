import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
export default function AdminPage({ role, permissions }) {
  return <CmsListPage title="Projects" apiPath="/api/admin/projects" columns={[{ key: "slug", label: "Slug" }, { key: "title", label: "Title" }, { key: "service", label: "Service" }]} editFields={[{ key: "slug", label: "Slug" }, { key: "title", label: "Title" }, { key: "service", label: "Service slug" }, { key: "summary", label: "Summary", type: "textarea" }]} canCreate={true} canDelete={true} role={role} permissions={permissions} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "content.view");
}
