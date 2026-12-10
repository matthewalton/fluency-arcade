import {
  getPackShell,
  listPacks,
  loadPack,
} from "@fluency-arcade/core/packs/index";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { siteCopy } from "@/config/site";
import {
  learnContent,
  learnPath,
  learnSlug,
  packIdForSlug,
} from "@/features/learn/learnPage";
import { LearnScreen } from "@/features/learn/LearnScreen";
import { learnMetadata } from "@/lib/seo";

/** One static page per pack, built at build time; any other slug is a 404 (`packFor`). */
export function generateStaticParams() {
  return listPacks().map((p) => ({ language: learnSlug(p.target.name) }));
}

/** The pack this page's slug names; a 404 for none. */
async function packFor(params: PageProps<"/learn/[language]">["params"]) {
  const id = packIdForSlug((await params).language);

  if (!id) {
    notFound();
  }

  return id;
}

export async function generateMetadata({
  params,
}: PageProps<"/learn/[language]">): Promise<Metadata> {
  const { name } = getPackShell(await packFor(params)).meta.target;

  return learnMetadata(await siteCopy(), name, learnPath(name));
}

/**
 * A language's public page (`/learn/korean`), for search and ads: not linked
 * from inside the app. Built at build time from the pack; no session.
 */
export default function LearnPage({ params }: PageProps<"/learn/[language]">) {
  // The params are read in a Suspense hole, so the route keeps a static shell
  // to fall back on: without it, re-rendering the page after a sign-out
  // (`renderAccountAgain` revalidates every page) fails.
  return (
    <Suspense>
      <Learn params={params} />
    </Suspense>
  );
}

async function Learn({
  params,
}: Pick<PageProps<"/learn/[language]">, "params">) {
  const id = await packFor(params);
  const pack = await loadPack(id);

  return (
    <LearnScreen
      packId={id}
      pack={getPackShell(id)}
      content={learnContent(pack)}
    />
  );
}
