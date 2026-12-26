import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
export default function AdminPage({ role, permissions }) {
  return <CmsListPage title="Services" apiPath="/api/admin/services" columns={[{ key: "slug", label: "Slug" }, { key: "title", label: "Title" }]} editFields={[{ key: "title", label: "Title" }, { key: "summary", label: "Summary", type: "textarea" }, { key: "intro", label: "Intro", type: "textarea" }]} canCreate={false} canDelete={false} role={role} permissions={permissions} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "content.view");
}
