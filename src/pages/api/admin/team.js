import { createAdminCrudHandler } from "@/lib/supabase/apiFactory";
import { team } from "@/lib/supabase/cms";
import { TEAM_LINK_FIELDS, validateTeamPayload } from "@/lib/teamProfile";

export default createAdminCrudHandler({
  repo: team,
  table: "team",
  module: "content",
  allowedFields: ["slug", "name", "role", "bio", "photo_url", "placeholder", "sort_order", "email", ...Object.keys(TEAM_LINK_FIELDS)],
  requiredOnCreate: ["slug", "name"],
  fieldTypes: { image: ["photo_url"], bool: ["placeholder"] },
  validate: validateTeamPayload,
});
