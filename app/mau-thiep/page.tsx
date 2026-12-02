import { redirect } from "next/navigation";
import { SITE_LINKS } from "@/config/site";

export default function DesignerTemplatesPage() {
  redirect(SITE_LINKS.templates);
}
