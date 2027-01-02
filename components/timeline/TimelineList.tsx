"use client";

import { useCallback, useMemo, useState } from "react";
import { createPortal } from "react-dom";

import { ProjectModal } from "@/components/projects/ProjectModal";
import { Badge } from "@/components/ui/Badge";
import { useRegisterConsoleCapabilities } from "@/lib/console/ConsoleCapabilities";
import { findProjectByQuery } from "@/lib/data/find-project";
import { monogram } from "@/lib/data/monogram";
import type { ProjectOverview } from "@/lib/data/overview";
import { getProjectDisplayName } from "@/lib/data/project-name";
import { formatTimelineHeading, formatTimelinePeriod } from "@/lib/data/timeline-format";
import type { Project, TimelineItem, TimelineType } from "@/lib/data/types";
import type { Dictionary } from "@/lib/i18n/dictionaries/ko";
import type { Locale } from "@/lib/i18n/locales";
import { useTheme } from "@/lib/theme/ThemeProvider";

import styles from "./TimelineList.module.css";

const TYPES: TimelineType[] = ["career", "award", "cert", "group", "edu"];
const ALL_KEYS = ["all", ...TYPES] as const;

function dotClass(type: TimelineType): string {
  if (type === "award") return styles.dotAward;
  if (type === "career") return styles.dotCareer;
  return styles.dotOther;
}

function groupByYear(items: TimelineItem[]) {
  const map = new Map<string, TimelineItem[]>();
  for (const item of items) {
    const year = item.startedAt.slice(0, 4);
    const list = map.get(year) ?? [];
    list.push(item);
    map.set(year, list);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([year, yearItems]) => ({ year, items: yearItems }));
}

/**
 * 카테고리 칩(단일 선택) + 연도별 세로 타임라인 (spec §4.3,
 * 시안 Timeline.dc.html). 필터는 URL에 남기지 않는다.
 * Related-project chips open ProjectModal without changing the URL, like
 * the main page; prev/next moves within the list the popup was opened from.
 */
export function TimelineList({
  lang,
  dict,
  items,
  projects,
  overviews,
}: {
  lang: Locale;
  dict: Dictionary;
  items: TimelineItem[];
  /** Every project referenced by `items`, in timeline order. */
  projects: Project[];
  overviews: Record<string, ProjectOverview>;
}) {
  const [active, setActive] = useState<TimelineType | "all">("all");
  const { theme, mounted } = useTheme();
  const [popup, setPopup] = useState<{ id: string; list: Project[] } | null>(null);

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const filtered = active === "all" ? items : items.filter((i) => i.type === active);
  const years = groupByYear(filtered);

  const consoleApplyFilter = useCallback(
    (args: string[]) => {
      const key = args[0]?.toLowerCase();
      const match = ALL_KEYS.find((k) => k === key);
      if (!match) return undefined;
      setActive(match);
      const label = match === "all" ? dict.timelinePage.all : dict.timelinePage.types[match];
      return { group: "filter", label, added: true };
    },
    [dict],
  );

  const consoleOpenProject = useCallback(
    (query: string) => {
      const found = findProjectByQuery(projects, query);
      if (!found) return null;
      // Scope prev/next to the first (newest) timeline item that references
      // the project, same as opening it from that item's chip. Prefer items
      // visible under the current filter.
      const refs = (i: TimelineItem) => i.projects?.includes(found.id);
      const owner = filtered.find(refs) ?? items.find(refs);
      const list = (owner?.projects ?? [found.id])
        .map((id) => projectById.get(id))
        .filter((p): p is Project => !!p);
      setPopup({ id: found.id, list });
      return getProjectDisplayName(found, lang);
    },
    [projects, filtered, items, projectById, lang],
  );

  useRegisterConsoleCapabilities(
    useMemo(
      () => ({
        filter: { apply: consoleApplyFilter, help: dict.console.filterTimelineHelp },
        reset: () => setActive("all"),
        projects: {
          list: () => projects.map((p) => ({ id: p.id, name: getProjectDisplayName(p, lang) })),
          open: consoleOpenProject,
          close: () => setPopup(null),
        },
      }),
      [consoleApplyFilter, consoleOpenProject, projects, lang, dict],
    ),
  );

  return (
    <>
      <section aria-label={dict.timelinePage.filterAria} className={styles.filterSection}>
        <div role="group" aria-label={dict.timelinePage.filterAria} className={styles.chips}>
          <button
            type="button"
            className={`${styles.chip} ${active === "all" ? styles.chipOn : ""}`}
            onClick={() => setActive("all")}
            aria-pressed={active === "all"}
          >
            {dict.timelinePage.all}
            <span className={styles.chipCount}>{items.length}</span>
          </button>
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              className={`${styles.chip} ${active === t ? styles.chipOn : ""}`}
              onClick={() => setActive(t)}
              aria-pressed={active === t}
            >
              {dict.timelinePage.types[t]}
              <span className={styles.chipCount}>
                {items.filter((i) => i.type === t).length}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section aria-label={dict.timelinePage.listAria} className={styles.timelineSection}>
        <div aria-hidden="true" className={styles.axis} />
        {years.map((yr) => (
          <div key={yr.year} className={styles.row}>
            <div className={styles.yearCol}>{yr.year}</div>
            <div className={styles.itemsCol}>
              {yr.items.map((item, i) => {
                const { heading, sub } = formatTimelineHeading(item, lang);
                const related = (item.projects ?? [])
                  .map((id) => projectById.get(id))
                  .filter((p): p is Project => !!p);
                return (
                  <article key={i} className={styles.item}>
                    <span aria-hidden="true" className={`${styles.dot} ${dotClass(item.type)}`} />
                    <div className={styles.itemTop}>
                      <span className={styles.typeTag}>{dict.timelinePage.types[item.type]}</span>
                      <span className={`mono ${styles.date}`}>{formatTimelinePeriod(item)}</span>
                    </div>
                    <h2 className={styles.heading}>
                      {item.link ? (
                        // Stretched link: its ::after covers the whole card so the
                        // card stays clickable without nesting the chips in <a>.
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noreferrer"
                          className={styles.stretchedLink}
                        >
                          {heading}
                        </a>
                      ) : (
                        heading
                      )}
                    </h2>
                    {sub ? <p className={styles.sub}>{sub}</p> : null}
                    {related.length > 0 ? (
                      <div
                        role="group"
                        aria-label={dict.timelinePage.relatedProjects}
                        className={styles.related}
                      >
                        {related.map((p) => {
                          const name = getProjectDisplayName(p, lang);
                          // Same light-theme variant rule as ProjectCard: only after mount.
                          const logoSrc =
                            mounted && theme === "light" && p.logo?.srcOnLight
                              ? p.logo.srcOnLight
                              : p.logo?.src;
                          return (
                            <Badge
                              key={p.id}
                              onClick={() => setPopup({ id: p.id, list: related })}
                              ariaHasPopup="dialog"
                              mono={monogram(name)}
                              logoSrc={logoSrc}
                              logoBackground={p.logo?.background}
                              logoPadding={p.logo?.padding}
                            >
                              {name}
                            </Badge>
                          );
                        })}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* Portaled to <body>: the page wrapper is a z-index:1 stacking context,
          which would keep the overlay below the fixed nav and bottom dock.
          popup is only set after a click, so document exists here. */}
      {popup
        ? createPortal(
            <ProjectModal
              projects={popup.list}
              overviews={overviews}
              currentId={popup.id}
              onClose={() => setPopup(null)}
              onNavigate={(id) => setPopup((cur) => (cur ? { ...cur, id } : cur))}
            />,
            document.body,
          )
        : null}
    </>
  );
}
