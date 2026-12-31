import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { product } from "@config";
import "./globals.css";

const head = localFont({ src: "../fonts/brygada-1918.woff2", weight: "400 700", variable: "--head", display: "swap" });
const text = localFont({ src: "../fonts/atkinson-hyperlegible-next.woff2", weight: "200 800", variable: "--text", display: "swap" });

export function generateMetadata(): Metadata {
  const description = "For funeral homes. See every fund that helps a family pay for a funeral, what each will give for this bill, and print the claims ready to sign.";
  return {
    metadataBase: new URL(process.env.APP_URL || `http://127.0.0.1:${process.env.PORT || product.port}`),
    title: { default: `${product.name}: help with paying for a funeral, worked out`, template: `%s | ${product.name}` }, description,
    openGraph: { siteName: product.name, type: "website", description, images: [{ url: "/share.png", width: 1200, height: 630, alt: "A funeral bill crossing the limit where state help stops" }] },
    twitter: { card: "summary_large_image" },
  };
}
// The public address is set when the server starts, not when it is built.
export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#f3f0f6" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${head.variable} ${text.variable}`}><body>{children}</body></html>;
}
