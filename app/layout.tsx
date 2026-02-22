import "./globals.css";
import { Sidebar } from "@/components/sidebar";
import { RightPanel } from "@/components/right-panel";
import { HeaderBar } from "@/components/header-bar";
import { ContextProvider } from "@/components/context-switcher";
import { ensureDevContext } from "@/lib/devContext";
import DevContextBootstrap from "./DevContextBootstrap";
export const metadata = {
  title: "Astrix Console",
  description: "Astrix Brain Console",
};

import { WorkspaceProvider } from "@/lib/workspace";
import { RightPanelProvider } from "@/lib/rightpanel";


export default function RootLayout({ children }: { children: React.ReactNode }) {
   ensureDevContext();
  return (
    <html lang="en">
      <body>
        <DevContextBootstrap />
        <WorkspaceProvider>
          <ContextProvider>
          <RightPanelProvider>
            <div className="flex min-h-screen bg-gray-50">
              <Sidebar />
              <div className="flex-1 min-w-0">
                <div data-astrix-snapshot="header">
                  <HeaderBar />
                </div>
                <main data-astrix-snapshot="main" className="p-6">{children}</main>
              </div>
              <RightPanel />
            </div>
          </RightPanelProvider>
                  </ContextProvider>
        </WorkspaceProvider>
      </body>
    </html>
  );
}
