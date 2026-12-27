import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
import { IMPACT_SECTIONS } from "@/lib/contentOptions";

const FIELDS = [
  { key: "label", label: "Label", required: true, help: "What is counted, e.g. \"Students trained\"." },
  { key: "value", label: "Value", required: true, help: "The figure as shown, e.g. 250+." },
  { key: "section", label: "Section", type: "select", options: IMPACT_SECTIONS },
  { key: "note", label: "Note", help: "Optional context shown under the figure." },
  { key: "sort_order", label: "Order", type: "number", help: "Lower numbers come first." },
  { key: "placeholder", label: "Placeholder (figure not confirmed)", type: "checkbox", help: "Shows a \"To be supplied\" badge. Untick once the figure is real." },
];

const COLUMNS = [{ key: "label", label: "Label" }, { key: "value", label: "Value" }, { key: "section", label: "Section" }, { key: "placeholder", label: "Placeholder", type: "boolean" }];

export default function AdminPage({ role, permissions }) {
  return (
    <CmsListPage
      title="Impact figures"
      intro="Figures on the Impact page, grouped by section."
      apiPath="/api/admin/impact"
      columns={COLUMNS}
      editFields={FIELDS}
      canCreate={true}
      canDelete={true}
      role={role}
      permissions={permissions}
    />
  );
}

AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "content.view");
}
