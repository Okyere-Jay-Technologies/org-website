import { IMPACT_SECTIONS } from "@/lib/contentOptions";
import { createAdminCrudHandler } from "@/lib/supabase/apiFactory";
import { impact } from "@/lib/supabase/cms";

export default createAdminCrudHandler({
  repo: impact,
  table: "impact_figures",
  module: "content",
  allowedFields: ["label", "value", "section", "note", "placeholder", "sort_order"],
  requiredOnCreate: ["label", "value"],
  fieldTypes: { int: ["sort_order"], bool: ["placeholder"], choice: { section: IMPACT_SECTIONS } },
});
