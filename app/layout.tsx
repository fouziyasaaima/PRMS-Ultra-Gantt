import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PRMS | Project & Resource Management",
  description: "Secure PRMS project management workspace",
  robots: { index: false, follow: false }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
