import type { Metadata } from "next";

import { HomeScreen } from "@/components/HomeScreen";
import { siteCopy } from "@/config/site";
import { indexedMetadata } from "@/lib/seo";

const copy = siteCopy();

export const metadata: Metadata = indexedMetadata(copy, "/", copy.homeTitle);

export default function Home() {
  return <HomeScreen />;
}
