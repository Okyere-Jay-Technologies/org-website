import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
export default function AdminPage({ role, permissions }) {
  return <CmsListPage title="Blog posts" apiPath="/api/admin/posts" columns={[{ key: "slug", label: "Slug" }, { key: "title", label: "Title" }, { key: "category", label: "Category" }]} editFields={[{ key: "slug", label: "Slug" }, { key: "title", label: "Title" }, { key: "category", label: "Category" }, { key: "summary", label: "Summary", type: "textarea" }]} canCreate={true} canDelete={true} role={role} permissions={permissions} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "content.view");
}
