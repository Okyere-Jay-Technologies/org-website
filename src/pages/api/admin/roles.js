import { JOB_TYPES } from "@/lib/contentOptions";
import { createAdminCrudHandler } from "@/lib/supabase/apiFactory";
import { openRoles } from "@/lib/supabase/cms";

export default createAdminCrudHandler({
  repo: openRoles,
  table: "open_roles",
  module: "jobs",
  allowedFields: ["slug", "title", "dept", "type", "location", "summary", "body", "sample", "active", "closes_at"],
  requiredOnCreate: ["slug", "title"],
  fieldTypes: { blocks: ["body"], bool: ["sample", "active"], date: ["closes_at"], choice: { type: JOB_TYPES } },
});
