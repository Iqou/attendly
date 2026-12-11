import type { Metadata } from "next";
import { connection } from "next/server";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Attendly | Classroom Attendance", template: "%s | Attendly" },
  description: "QR attendance for classes, with separate teacher and student workspaces.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Rendering per request allows Next.js to apply the proxy's nonce to its scripts.
  await connection();
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
