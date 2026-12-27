import { createAdminCrudHandler } from "@/lib/supabase/apiFactory";
import { services } from "@/lib/supabase/cms";

export default createAdminCrudHandler({
  repo: services,
  table: "services",
  module: "content",
  allowedFields: ["slug", "title", "short_title", "icon", "summary", "intro", "capabilities", "related", "image_url", "sort_order"],
  requiredOnCreate: ["slug", "title"],
  methods: ["GET", "POST", "PUT", "DELETE"],
  fieldTypes: { image: ["image_url"], int: ["sort_order"], list: ["capabilities", "related"] },
});
