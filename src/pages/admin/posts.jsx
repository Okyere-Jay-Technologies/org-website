import CmsListPage from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
import { POST_CATEGORIES } from "@/lib/contentOptions";

const FIELDS = [
  { key: "title", label: "Title", required: true },
  { key: "slug", label: "Slug", required: true, help: "Lowercase words with dashes, used in the address: /blog/your-slug." },
  { key: "category", label: "Category", type: "select", options: POST_CATEGORIES },
  { key: "summary", label: "Summary", type: "textarea", rows: 3, help: "Shown on the post card and as the search engine description." },
  { key: "body", label: "Body", type: "blocks" },
  { key: "image_url", label: "Cover image", type: "image", folder: "posts" },
  { key: "image_alt", label: "Cover image alt text" },
  { key: "author", label: "Author", help: "Optional." },
  { key: "date", label: "Publish date", type: "date", help: "Optional. Shown on the post." },
  { key: "sample", label: "Sample post", type: "checkbox", help: "Marks the post as an illustrative example." },
];

const COLUMNS = [{ key: "image_url", label: "Cover", type: "image" }, { key: "title", label: "Title" }, { key: "category", label: "Category" }, { key: "date", label: "Date" }];

export default function AdminPage({ role, permissions }) {
  return (
    <CmsListPage
      title="Blog posts"
      intro="Articles on the Blog page. Write the body as plain text: a blank line starts a new block, ## makes a heading, - makes a bullet list, 1. makes numbered steps and > makes a quote."
      apiPath="/api/admin/posts"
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
