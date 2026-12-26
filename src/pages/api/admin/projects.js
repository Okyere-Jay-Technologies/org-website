import { createAdminCrudHandler } from "@/lib/supabase/apiFactory";
import { projects } from "@/lib/supabase/cms";

export default createAdminCrudHandler({
  repo: projects,
  table: "projects",
  module: "content",
  allowedFields: ["slug", "title", "service", "image_url", "image_alt", "summary", "scope", "sample"],
  requiredOnCreate: ["slug", "title"],
});
