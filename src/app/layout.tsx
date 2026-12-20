import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "FirstEarn", description: "Beginner gigs backed by skill evidence. Demo payments only." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
