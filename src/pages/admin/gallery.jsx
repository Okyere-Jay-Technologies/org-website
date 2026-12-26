import CmsListPage from "@/components/admin/CmsListPage";
import { ROLES, requireAdminSession, getAdminSession } from "@/lib/supabase/auth";
export default function AdminPage({ role }) {
  return <CmsListPage title="Gallery" apiPath="/api/admin/gallery" columns={[{ key: "caption", label: "Caption" }, { key: "category", label: "Category" }]} editFields={[{ key: "caption", label: "Caption" }, { key: "category", label: "Category" }, { key: "alt", label: "Alt text" }]} canCreate={true} canDelete={true} role={role} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  const redirect = await requireAdminSession(req, res, [ROLES.ADMIN, ROLES.EDITOR]);
  if (redirect) return redirect;
  const session = await getAdminSession(req, res);
  return { props: { role: session?.role ?? null } };
}
