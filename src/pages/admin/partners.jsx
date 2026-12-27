import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
import { PARTNER_TYPES } from "@/lib/contentOptions";

const FIELDS = [
  { key: "name", label: "Name", required: true, help: "Also used as the logo's alt text." },
  { key: "type", label: "Type", type: "select", required: true, options: PARTNER_TYPES.map((t) => ({ value: t, label: t === "client" ? "Client" : "Partner" })), help: "Partners and clients are listed in separate groups on the Partners page." },
  { key: "logo_url", label: "Logo", type: "image", folder: "partners", help: "Upload a PNG, JPEG, WebP, GIF or AVIF up to 3 MB, or paste an https:// image URL." },
  { key: "website", label: "Website", type: "url", placeholder: "https://example.com", help: "Optional. The logo links here (opens in a new tab)." },
  { key: "placeholder", label: "Placeholder (no real logo yet)", type: "checkbox", help: "Shows a grey tile instead of a logo. Ignored once a logo is set." },
];

const COLUMNS = [{ key: "logo_url", label: "Logo", type: "image" }, { key: "name", label: "Name" }, { key: "type", label: "Type" }, { key: "website", label: "Website" }];

export default function AdminPage({ role, permissions }) {
  return (
    <CmsListPage
      title="Partners & clients"
      intro="Logos shown in the home page strip and on the Partners page. Upload a logo (a transparent PNG or WebP works best) and add the website so the logo links to it."
      apiPath="/api/admin/partners"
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
