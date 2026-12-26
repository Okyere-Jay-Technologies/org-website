import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";

export default function AdminMessages({ role, permissions }) {
  return (
    <CmsListPage
      title="Contact enquiries"
      apiPath="/api/admin/messages"
      columns={[
        { key: "reference", label: "Ref" },
        { key: "name", label: "Name" },
        { key: "email", label: "Email" },
        { key: "subject", label: "Subject" },
        { key: "status", label: "Status" },
      ]}
      editFields={[
        { key: "status", label: "Status", type: "select", options: ["new", "reviewed", "archived"] },
      ]}
      canCreate={false}
      canDelete={true}
      role={role}
      permissions={permissions}
    />
  );
}

AdminMessages.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, ["contacts.view", "messages.view"]);
}
