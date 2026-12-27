import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";

const FIELDS = [
  { key: "name", label: "Name" },
  { key: "slug", label: "Slug (lowercase-with-dashes, e.g. john-okyere)" },
  { key: "role", label: "Role" },
  { key: "bio", label: "Bio", type: "textarea" },
  { key: "email", label: "Public email (optional)", type: "email" },
  { key: "photo_url", label: "Photo", type: "image", folder: "team", help: "Optional. Upload a square photo up to 3 MB, or paste an https:// URL." },
  { key: "linkedin_url", label: "LinkedIn URL", type: "url" },
  { key: "x_url", label: "X (Twitter) URL", type: "url" },
  { key: "github_url", label: "GitHub URL", type: "url" },
  { key: "instagram_url", label: "Instagram URL", type: "url" },
  { key: "website_url", label: "Personal website URL", type: "url" },
  { key: "sort_order", label: "Order (0 shows first; the first person is featured)", type: "number" },
  { key: "placeholder", label: "Placeholder profile", type: "checkbox", help: "Shows a badge and hides the contact links. Untick for real people." },
];

export default function AdminPage({ role, permissions }) {
  return (
    <CmsListPage
      title="Team"
      intro="People on the About and Leadership pages. The first person (lowest order) is featured."
      apiPath="/api/admin/team"
      columns={[
        { key: "sort_order", label: "Order" },
        { key: "photo_url", label: "Photo", type: "image" },
        { key: "name", label: "Name" },
        { key: "role", label: "Role" },
        { key: "email", label: "Email" },
      ]}
      editFields={FIELDS}
      canCreate
      canDelete
      role={role}
      permissions={permissions}
    />
  );
}
AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "content.view");
}
