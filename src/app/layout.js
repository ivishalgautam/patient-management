import { GeistSans } from "geist/font/sans";
import "./globals.css";
import QueryProvider from "@/providers/query-client-provider";
import { Toaster } from "sonner";
import Context from "@/providers/auth-provider";
import Layout from "@/components/layout";

export const metadata = {
  // metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL),
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head></head>
      <body
        className={`${GeistSans.className} overflow-x-hidden`}
        suppressHydrationWarning={true}
      >
        <Toaster richColors />
        <QueryProvider>
          <Layout>{children}</Layout>
        </QueryProvider>
      </body>
    </html>
  );
}
