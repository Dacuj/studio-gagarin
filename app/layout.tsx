import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#08080b" };
export const metadata: Metadata = {
  title: "GAGAGAGAGAGAGAGAGAGAGAGAGAGAGAGAGAGAGA",
  description: "Studio Gagarin. Interviste e serigrafie.",
  icons: { icon: "/ga.svg" },
  robots: { index: false, follow: false },
};
// Register before the framework's own popstate listener. Otherwise static
// hosting reloads a full document when traversing client-only section changes.
const indexHistory = `window.addEventListener("popstate", function (event) {
  if (event.state?.gaIndex) {
    event.stopImmediatePropagation();
    window.dispatchEvent(new Event("ga:section"));
  }
});`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it">
    <head><script dangerouslySetInnerHTML={{__html: indexHistory}} /></head>
    <body>
      {children}
      <div className="edge edge-top" aria-hidden="true" />
      <div className="edge edge-bottom" aria-hidden="true" />
    </body>
  </html>;
}
