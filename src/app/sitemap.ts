import type { MetadataRoute } from "next";
import { env } from "@/server/env";
import { fundPages } from "@/site/funds";
export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap { return ["", "/how-it-works", "/funds", ...fundPages.map((f) => `/funds/${f.slug}`), "/pricing", "/method", "/help", "/contact", "/privacy", "/terms"].map((p) => ({ url: env.appUrl + p })); }
