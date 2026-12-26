import { createAdminCrudHandler } from "@/lib/supabase/apiFactory";
import { impact } from "@/lib/supabase/cms";

export default createAdminCrudHandler({
  repo: impact,
  table: "impact_figures",
  module: "content",
  allowedFields: ["label", "value", "section", "note", "placeholder", "sort_order"],
  requiredOnCreate: ["label", "value"],
});
