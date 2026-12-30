import { PrologueVideo } from "./prologue-video";
import type { Metadata } from "next";

export const viewport = { themeColor: "#000000" };

export const metadata: Metadata = {
  title: "GAGAGAGAGAGAGAGAGAGAGAGAGAGAGAGAGAGAGA",
  description: "Studio Gagarin. Interviste e serigrafie.",
  robots: { index: false, follow: false },
};

export default function VideoHome() {
  return <PrologueVideo />;
}
