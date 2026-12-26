import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
export default function AdminPage({ role, permissions }) {
  return <CmsListPage title="Gallery" apiPath="/api/admin/gallery" columns={[{ key: "caption", label: "Caption" }, { key: "category", label: "Category" }]} editFields={[{ key: "caption", label: "Caption" }, { key: "category", label: "Category" }, { key: "alt", label: "Alt text" }, { key: "image_url", label: "Image URL" }]} canCreate={true} canDelete={true} role={role} permissions={permissions} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "content.view");
}
