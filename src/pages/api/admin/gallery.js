import { GALLERY_CATEGORIES } from "@/lib/contentOptions";
import { createAdminCrudHandler } from "@/lib/supabase/apiFactory";
import { gallery } from "@/lib/supabase/cms";

export default createAdminCrudHandler({
  repo: gallery,
  table: "gallery",
  module: "content",
  allowedFields: ["image_url", "alt", "caption", "category", "placeholder"],
  requiredOnCreate: ["image_url", "alt"],
  fieldTypes: { image: ["image_url"], bool: ["placeholder"], choice: { category: GALLERY_CATEGORIES } },
});
