import "./globals.css";
import { Outfit, Fira_Code } from "next/font/google";
import { Toaster } from "sonner";
import QueryProvider from "@/providers/query-client-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import Layout from "@/components/layout";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-sans" });
const firaCode = Fira_Code({ subsets: ["latin"], variable: "--font-mono" });

export const metadata = {
  title: { template: "%s | Dr. Dipti", default: "Dr. Dipti" },
  description: "Dr. Dipti practice dashboard",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${outfit.variable} ${firaCode.variable} bg-background overscroll-none font-sans antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <QueryProvider>
            <Layout>{children}</Layout>
          </QueryProvider>
        </ThemeProvider>
        <Toaster richColors closeButton position="top-right" />
      </body>
    </html>
  );
}
