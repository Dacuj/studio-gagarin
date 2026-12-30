import type { Metadata } from "next";
import { PrologueVideo } from "./home-video/prologue-video";

export const viewport = { themeColor: "#000000" };

export const metadata: Metadata = {
  title: "GAGAGAGAGAGAGAGAGAGAGAGAGAGAGAGAGAGAGA",
  description: "Studio Gagarin. Blank generation, interviste e serigrafie.",
};

export default function Home() {
  return <PrologueVideo />;
}
