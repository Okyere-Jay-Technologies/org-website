import CmsListPage from "@/components/admin/CmsListPage";
import { ROLES, requireAdminSession, getAdminSession } from "@/lib/supabase/auth";
export default function AdminPage({ role }) {
  return <CmsListPage title="Impact figures" apiPath="/api/admin/impact" columns={[{ key: "label", label: "Label" }, { key: "value", label: "Value" }]} editFields={[{ key: "label", label: "Label" }, { key: "value", label: "Value" }, { key: "note", label: "Note" }]} canCreate={false} canDelete={false} role={role} />;
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  const redirect = await requireAdminSession(req, res, [ROLES.ADMIN, ROLES.EDITOR]);
  if (redirect) return redirect;
  const session = await getAdminSession(req, res);
  return { props: { role: session?.role ?? null } };
}
