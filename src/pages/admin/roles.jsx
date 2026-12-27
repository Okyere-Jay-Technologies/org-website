import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
import { JOB_TYPES } from "@/lib/contentOptions";

const FIELDS = [
  { key: "title", label: "Job title", required: true },
  { key: "slug", label: "Slug", required: true, help: "Lowercase words with dashes, e.g. software-engineer." },
  { key: "dept", label: "Department", placeholder: "Engineering" },
  { key: "type", label: "Type", type: "select", options: JOB_TYPES },
  { key: "location", label: "Location", placeholder: "Accra, Ghana" },
  { key: "summary", label: "Summary", type: "textarea", rows: 3 },
  { key: "body", label: "Description", type: "blocks", help: "A blank line starts a new block; ## heading, - bullet, 1. step." },
  { key: "closes_at", label: "Closing date", type: "date", help: "Optional. The role is hidden after this date." },
  { key: "active", label: "Active (shown on the site)", type: "checkbox" },
  { key: "sample", label: "Sample listing", type: "checkbox" },
];

const COLUMNS = [{ key: "title", label: "Title" }, { key: "dept", label: "Department" }, { key: "type", label: "Type" }, { key: "active", label: "Active", type: "boolean" }];

export default function AdminPage({ role, permissions }) {
  return (
    <CmsListPage
      title="Job listings"
      intro="Open roles on the Careers page. Inactive or closed roles are hidden from the site."
      apiPath="/api/admin/roles"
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
  return requireAdminPage(req, res, "jobs.view");
}
