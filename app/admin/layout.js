import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import "../../css/dashboard/style.css";
import { verifySessionToken } from "../../lib/session";

export default async function AdminLayout({ children }) {
  const cookieStore = await cookies();
  const session = verifySessionToken(cookieStore.get("citycare_session")?.value);
  if (!session) redirect("/login");

  return children;
}
