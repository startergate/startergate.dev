import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { TimelineList } from "@/components/timeline/TimelineList";
import { resolveOverview, type ProjectOverview } from "@/lib/data/overview";
import { getProjectById } from "@/lib/data/projects";
import { getTimelineItems } from "@/lib/data/timeline";
import type { Project } from "@/lib/data/types";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/locales";
import { SITE_TITLE, getPageUrlMetadata } from "@/lib/site-meta";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/timeline">): Promise<Metadata> {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const dict = await getDictionary(locale);
  const title = dict.pageTitles.timeline;
  return {
    title,
    ...getPageUrlMetadata(locale, "timeline/", `${title} | ${SITE_TITLE}`),
  };
}

export default async function TimelinePage({
  params,
}: PageProps<"/[lang]/timeline">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const dict = await getDictionary(locale);
  const items = getTimelineItems();

  // Projects referenced by timeline items, in timeline order, with their
  // popup bodies resolved on the server (ProjectModal needs overviews).
  const projects: Project[] = [];
  const overviews: Record<string, ProjectOverview> = {};
  const seen = new Set<string>();
  for (const item of items) {
    for (const id of item.projects ?? []) {
      if (seen.has(id)) continue;
      seen.add(id);
      const project = getProjectById(id);
      if (!project) continue; // getTimelineItems already throws on unknown ids
      projects.push(project);
      overviews[id] = resolveOverview(project, locale);
    }
  }

  return (
    <div className="wrap" style={{ position: "relative", zIndex: 1 }}>
      <PageHeader title={dict.pageTitles.timeline} />
      <TimelineList
        lang={locale}
        dict={dict}
        items={items}
        projects={projects}
        overviews={overviews}
      />
    </div>
  );
}
