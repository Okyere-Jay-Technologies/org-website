import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
import { SERVICE_SLUGS } from "@/lib/contentOptions";

const FIELDS = [
  { key: "title", label: "Title", required: true },
  { key: "slug", label: "Slug", required: true, help: "Lowercase words with dashes, used in the page address: /projects/your-slug." },
  { key: "service", label: "Service", type: "select", options: SERVICE_SLUGS, help: "The service category this project belongs to." },
  { key: "summary", label: "Summary", type: "textarea", rows: 4, help: "One or two sentences shown on the project card and at the top of the page." },
  { key: "scope", label: "Scope of work", type: "list", rows: 6, help: "One item per line. Shown as a list on the project page." },
  { key: "image_url", label: "Image", type: "image", folder: "projects" },
  { key: "image_alt", label: "Image alt text", help: "Describe the image. Leave empty to use the title." },
  { key: "sample", label: "Sample project", type: "checkbox", help: "Marks the project as an illustrative example." },
];

const COLUMNS = [{ key: "image_url", label: "Image", type: "image" }, { key: "title", label: "Title" }, { key: "service", label: "Service" }, { key: "sample", label: "Sample", type: "boolean" }];

export default function AdminPage({ role, permissions }) {
  return (
    <CmsListPage
      title="Projects"
      intro="Case studies on the Projects page and the home page."
      apiPath="/api/admin/projects"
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
