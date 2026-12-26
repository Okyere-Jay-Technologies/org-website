import CmsListPage from "@/components/admin/CmsListPage";
import { ROLES, getAdminSession, requireAdminSession } from "@/lib/supabase/auth";

export default function AdminMessages({ role }) {
  return (
    <CmsListPage
      title="Messages"
      apiPath="/api/admin/messages"
      columns={[
        { key: "name", label: "Name" },
        { key: "email", label: "Email" },
        { key: "subject", label: "Subject" },
        { key: "status", label: "Status" },
      ]}
      editFields={[
        { key: "status", label: "Status (new | reviewed | archived)", type: "select", options: ["new", "reviewed", "archived"] },
      ]}
      canCreate={false}
      canDelete={true}
      role={role}
    />
  );
}

AdminMessages.layout = "none";

export async function getServerSideProps({ req, res }) {
  const redirect = await requireAdminSession(req, res, [ROLES.ADMIN, ROLES.EDITOR]);
  if (redirect) return redirect;
  const session = await getAdminSession(req, res);
  return { props: { role: session?.role ?? null } };
}
