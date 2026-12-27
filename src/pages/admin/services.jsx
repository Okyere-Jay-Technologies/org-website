import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
import { ICON_NAMES } from "@/components/ui/Icon";
import { SERVICE_SLUGS } from "@/lib/contentOptions";

const FIELDS = [
  { key: "title", label: "Title", required: true },
  { key: "short_title", label: "Short title", help: "Optional shorter name for menus and cards." },
  { key: "icon", label: "Icon", type: "select", options: ICON_NAMES },
  { key: "summary", label: "Summary", type: "textarea", rows: 3, help: "Shown on service cards." },
  { key: "intro", label: "Introduction", type: "textarea", rows: 6, help: "The opening text on the service page." },
  { key: "capabilities", label: "Capabilities", type: "list", rows: 8, help: "One per line. Listed on the service page." },
  { key: "related", label: "Related services", type: "list", rows: 3, help: `Slugs of other services, one per line. Available: ${SERVICE_SLUGS.join(", ")}.` },
  { key: "image_url", label: "Image", type: "image", folder: "services", help: "Optional. Replaces the built-in image for this service." },
  { key: "sort_order", label: "Order", type: "number", help: "Lower numbers come first." },
];

const COLUMNS = [{ key: "sort_order", label: "Order" }, { key: "title", label: "Title" }, { key: "slug", label: "Slug" }, { key: "capabilities", label: "Capabilities" }];

export default function AdminPage({ role, permissions }) {
  return (
    <CmsListPage
      title="Services"
      intro="The ten service categories. Each one has a page at /services/slug; the list and order come from here."
      apiPath="/api/admin/services"
      columns={COLUMNS}
      editFields={FIELDS}
      canCreate={false}
      canDelete={false}
      role={role}
      permissions={permissions}
    />
  );
}

AdminPage.layout = "none";
export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "content.view");
}
