import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCaseForUser } from "@/lib/cases";

// Access is checked here, outside the page's loading boundary: notFound() must run before streaming starts,
// otherwise a foreign or missing case would answer 200 instead of 404. The page reuses the cached read.
export default async function CaseLayout({ children, params }: LayoutProps<"/admin/pripady/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  if (!(await getCaseForUser(user, id))) notFound();
  return children;
}
