import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Navbar } from "./_components/layout/Navbar";
import { SiteAnalytics } from "./_components/SiteAnalytics";
import { publicPageMetadata, siteConfig } from "./_config/site-metadata";
import { THEME_INIT_SCRIPT } from "./_config/theme";

export const viewport: Viewport = { viewportFit: "cover" };

const home = publicPageMetadata("/", siteConfig.title, siteConfig.description);

export const metadata: Metadata = {
  metadataBase: siteConfig.url,
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.shortName}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.shortName, url: siteConfig.url }],
  creator: siteConfig.shortName,
  publisher: siteConfig.shortName,
  keywords: siteConfig.keywords,
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
  },
  openGraph: home.openGraph,
  twitter: home.twitter,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  category: "technology",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        <Navbar />
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
