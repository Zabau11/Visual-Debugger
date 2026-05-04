import { BackgroundBlobs } from "@/components/layout/background-blobs";
import { MobileDock } from "@/components/layout/mobile-dock";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

type AppShellProps = {
  children: React.ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="relative min-h-[100dvh] overflow-x-clip pb-24 xl:pb-0">
      <BackgroundBlobs />

      <div className="mx-auto w-full max-w-[1540px] px-3 py-3 sm:px-5 sm:py-5 lg:px-6 lg:py-6">
        <Topbar />

        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <main className="ui-surface ui-shell-frame min-w-0 p-4 sm:p-5 lg:p-6">{children}</main>
          <aside className="hidden xl:block">
            <Sidebar />
          </aside>
        </div>
      </div>

      <MobileDock />
    </div>
  );
}
