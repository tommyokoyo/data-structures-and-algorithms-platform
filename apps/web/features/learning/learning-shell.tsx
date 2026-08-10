"use client";

import { createLearningProgression, learningNavigationGroups } from "@alp/algorithms";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

type LearningShellProps = {
  children: ReactNode;
  currentId: string;
  title: string;
};

function NavigationContent({ activeHref, onNavigate }: { activeHref: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Learning navigation" className="learning-nav">
      <p className="learning-nav__eyebrow">Learn</p>
      {learningNavigationGroups.map((group) => (
        <section className="learning-nav__group" key={group.id} aria-labelledby={`learning-group-${group.id}`}>
          <h2 className="learning-nav__group-title" id={`learning-group-${group.id}`}>{group.title}</h2>
          <ul className="learning-nav__list">
            {group.items.map((item) => {
              const active = item.href === activeHref;
              return (
                <li key={item.id}>
                  <Link
                    aria-current={active ? "page" : undefined}
                    className={["learning-nav__link", active ? "learning-nav__link--active" : ""].join(" ")}
                    href={item.href}
                    {...(onNavigate ? { onClick: onNavigate } : {})}
                  >
                    <span>{item.title}</span>
                    {active ? <span className="learning-nav__current">Current</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </nav>
  );
}

export function LearningProgressionLinks({ currentId }: { currentId: string }) {
  const progression = createLearningProgression(currentId);
  return (
    <nav aria-label="Learning progression" className="grid gap-3 sm:grid-cols-2">
      {progression.previous ? (
        <Link className="rounded-md border theme-surface p-4 hover:border-[var(--primary)]" href={progression.previous.href}>
          <span className="block text-sm theme-muted">Previous</span>
          <span className="font-semibold">{progression.previous.title}</span>
        </Link>
      ) : <span />}
      {progression.next ? (
        <Link className="rounded-md border theme-surface p-4 text-right hover:border-[var(--primary)]" href={progression.next.href}>
          <span className="block text-sm theme-muted">Next</span>
          <span className="font-semibold">{progression.next.title}</span>
        </Link>
      ) : null}
    </nav>
  );
}

export function LearningShell({ children, currentId, title }: LearningShellProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
      if (event.key !== "Tab") return;
      const drawer = document.querySelector<HTMLElement>("[data-learning-drawer]");
      const focusable = Array.from(
        drawer?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [],
      );
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const closeDrawer = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className="learning-shell" data-current-learning-id={currentId}>
      <aside className="learning-shell__sidebar">
        <NavigationContent activeHref={pathname} />
      </aside>

      <div className="learning-shell__mobile-bar">
        <button
          aria-controls="learning-navigation-drawer"
          aria-expanded={open}
          className="learning-shell__menu-button"
          onClick={() => setOpen(true)}
          ref={triggerRef}
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
          <span>Menu</span>
        </button>
        <span className="learning-shell__mobile-title">{title}</span>
      </div>

      {open ? (
        <div className="learning-drawer" role="presentation">
          <button className="learning-drawer__backdrop" aria-label="Close learning navigation" onClick={closeDrawer} type="button" />
          <div
            aria-label="Learning navigation drawer"
            aria-modal="true"
            className="learning-drawer__panel"
            data-learning-drawer
            id="learning-navigation-drawer"
            role="dialog"
          >
            <div className="learning-drawer__header">
              <h2>Learning navigation</h2>
              <button className="learning-drawer__close" onClick={closeDrawer} ref={closeRef} type="button">
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
                <span className="sr-only">Close navigation</span>
              </button>
            </div>
            <NavigationContent activeHref={pathname} onNavigate={closeDrawer} />
          </div>
        </div>
      ) : null}

      <div className="learning-shell__content">{children}</div>
    </div>
  );
}
