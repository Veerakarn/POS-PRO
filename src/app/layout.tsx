import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { PwaRegistration } from "@/components/pwa-registration";
import { PersistentNavigationProvider } from "@/components/workspace-navigation";

import "./globals.css";
import "./pos-workspace.css";
import "./workspace-shell.css";
import "./ui-standards.css";
import "./ipad-ui.css";
import "../components/customer-ordering.css";
import "./mobile-navigation.css";

export const metadata: Metadata = {
  title: "POS@PRO",
  description: "Restaurant operations platform",
  applicationName: "POS@PRO",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "POS@PRO" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#174d39",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="th">
      <body><PwaRegistration /><PersistentNavigationProvider>{children}</PersistentNavigationProvider></body>
    </html>
  );
}
