import { createAdminCrudHandler } from "@/lib/supabase/apiFactory";
import { posts } from "@/lib/supabase/cms";

export default createAdminCrudHandler({
  repo: posts,
  table: "posts",
  module: "content",
  allowedFields: ["slug", "title", "category", "image_url", "image_alt", "summary", "body", "sample", "author", "date"],
  requiredOnCreate: ["slug", "title"],
});
