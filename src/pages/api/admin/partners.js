import { PARTNER_TYPES } from "@/lib/contentOptions";
import { createAdminCrudHandler } from "@/lib/supabase/apiFactory";
import { partners } from "@/lib/supabase/cms";

export default createAdminCrudHandler({
  repo: partners,
  table: "partners",
  module: "content",
  allowedFields: ["name", "type", "logo_url", "website", "placeholder"],
  requiredOnCreate: ["name", "type"],
  fieldTypes: { image: ["logo_url"], link: ["website"], bool: ["placeholder"], choice: { type: PARTNER_TYPES } },
});
