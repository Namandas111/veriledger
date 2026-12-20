import { isAdminAuthenticated } from "@/lib/auth";
import { AdminConsole } from "@/components/AdminConsole";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const unlocked = await isAdminAuthenticated();
  return (
    <div className="architectural-grid py-14 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <AdminConsole initiallyUnlocked={unlocked} />
      </div>
    </div>
  );
}
