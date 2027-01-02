import Image from "@/components/ui/OptimizedImage";
import type { ReactNode } from "react";

import { getLinkIcon, type LinkIconType } from "@/lib/data/link-icons";

import styles from "./Badge.module.css";

/**
 * Shared badge (techs, links, GitHub/StackShare handles, related
 * projects). Renders a link with href, a button with onClick, otherwise a
 * plain badge (see the design's .badge/.logo).
 *
 * 로고는 두 가지 방식으로 준다: 링크 종류(`iconType`, 예: "github")를
 * 주면 `getLinkIcon`으로 직접 찾아 쓰고, 기술 스택처럼 링크 종류가
 * 아닌 다른 출처(`tech.logo`)의 로고는 `logoSrc` 등을 바로 넘긴다.
 */
export function Badge({
  href,
  onClick,
  ariaHasPopup,
  mono,
  iconType,
  logoSrc,
  logoBackground,
  logoPadding,
  className,
  logoClassName,
  children,
  style,
}: {
  href?: string;
  /** Renders a <button type="button"> when given and there is no href. */
  onClick?: () => void;
  /** aria-haspopup for the button form (e.g. "dialog" when it opens a popup). */
  ariaHasPopup?: "dialog";
  mono?: string;
  /**
   * `lib/data/link-icons.ts`의 링크 종류(예: "github", "stackshare").
   * 주면 로고를 직접 찾아 쓴다. 등록된 종류는 자동완성되지만, 사용자
   * 데이터(`l.type`)처럼 등록 안 된 임의의 문자열도 받는다 — 없는
   * 종류면 `getLinkIcon`이 그냥 못 찾을 뿐 오류는 아니다.
   */
  iconType?: LinkIconType | (string & {});
  logoSrc?: string;
  /** 흰색/검은색 한 가지뿐인 로고가 테마에 따라 안 보이는 걸 막는
   * 고정 배경색(데이터의 logo.background). */
  logoBackground?: string;
  /** 원본 이미지가 가장자리까지 꽉 차 있어 원형 틀에 잘리는 로고를
   * 위한 안쪽 여백(px, 데이터의 logo.padding) — 전부에 일괄로 주지
   * 않고 필요한 로고 데이터에만 지정한다. */
  logoPadding?: number;
  className?: string;
  logoClassName?: string;
  children: ReactNode;
  style?: React.CSSProperties;
}) {
  const icon = iconType ? getLinkIcon(iconType) : undefined;
  const resolvedLogoSrc = icon?.src ?? logoSrc;
  const resolvedLogoBackground = icon?.background ?? logoBackground;
  const resolvedLogoPadding = icon?.padding ?? logoPadding;

  const logoStyle: React.CSSProperties | undefined =
    resolvedLogoBackground || resolvedLogoPadding
      ? {
          ...(resolvedLogoBackground ? { background: resolvedLogoBackground } : null),
          ...(resolvedLogoPadding ? { padding: resolvedLogoPadding } : null),
        }
      : undefined;
  const content = (
    <>
      {/* In the button form the logo/monogram is decorative: keep it out of
          the accessible name so only the label is announced. */}
      <span
        className={`${styles.logo} ${logoClassName ?? ""}`}
        style={logoStyle}
        aria-hidden={onClick && !href ? true : undefined}
      >
        {resolvedLogoSrc ? (
          <Image
            src={`/images/${resolvedLogoSrc}`}
            alt=""
            width={26}
            height={26}
            className={styles.logoImg}
          />
        ) : (
          mono
        )}
      </span>
      {children}
    </>
  );
  const badgeClass = `${styles.badge} ${className ?? ""}`;
  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={badgeClass} style={style}>
        {content}
      </a>
    );
  }
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-haspopup={ariaHasPopup}
        className={`${badgeClass} ${styles.button}`}
        style={style}
      >
        {content}
      </button>
    );
  }
  return (
    <span className={badgeClass} style={style}>
      {content}
    </span>
  );
}
