import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
import { GALLERY_CATEGORIES } from "@/lib/contentOptions";

const FIELDS = [
  { key: "image_url", label: "Image", type: "image", folder: "gallery", required: true, help: "Upload up to 3 MB, or paste an https:// URL or a site path such as /images/company/office.webp." },
  { key: "alt", label: "Alt text", required: true, help: "Describe the photo for people using screen readers." },
  { key: "caption", label: "Caption", help: "Shown under the photo and in the lightbox." },
  { key: "category", label: "Category", type: "select", options: GALLERY_CATEGORIES },
  { key: "placeholder", label: "Placeholder (stock image)", type: "checkbox", help: "Adds a \"Placeholder image\" badge. Untick for real company photos." },
];

const COLUMNS = [{ key: "image_url", label: "Image", type: "image" }, { key: "caption", label: "Caption" }, { key: "category", label: "Category" }, { key: "placeholder", label: "Placeholder", type: "boolean" }];

export default function AdminPage({ role, permissions }) {
  return (
    <CmsListPage
      title="Gallery"
      intro="Photos on the Gallery page, filtered by category."
      apiPath="/api/admin/gallery"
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
