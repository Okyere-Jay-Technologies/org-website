import { createAdminCrudHandler } from "@/lib/supabase/apiFactory";
import { team } from "@/lib/supabase/cms";

export default createAdminCrudHandler({
  repo: team,
  table: "team",
  module: "content",
  allowedFields: ["slug", "name", "role", "bio", "photo_url", "placeholder", "sort_order"],
  requiredOnCreate: ["slug", "name"],
});
