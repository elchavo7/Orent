import { redirect } from "next/navigation";

// No admin dashboard of its own — /admin lands on the first admin tab.
// The admin-email gate still runs first in ./layout.tsx.
export default function AdminIndex() {
  redirect("/admin/settings");
}
