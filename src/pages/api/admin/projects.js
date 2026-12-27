import { SERVICE_SLUGS } from "@/lib/contentOptions";
import { createAdminCrudHandler } from "@/lib/supabase/apiFactory";
import { projects } from "@/lib/supabase/cms";

export default createAdminCrudHandler({
  repo: projects,
  table: "projects",
  module: "content",
  allowedFields: ["slug", "title", "service", "image_url", "image_alt", "summary", "scope", "sample"],
  requiredOnCreate: ["slug", "title"],
  fieldTypes: { image: ["image_url"], list: ["scope"], bool: ["sample"], choice: { service: SERVICE_SLUGS } },
});
