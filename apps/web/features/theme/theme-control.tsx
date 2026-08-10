"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme, type ThemePreference } from "./theme-provider";

const options: readonly { value: ThemePreference; label: string; icon: "system" | "light" | "dark" }[] = [
  { value: "system", label: "System", icon: "system" },
  { value: "light", label: "Light", icon: "light" },
  { value: "dark", label: "Dark", icon: "dark" },
];

function ThemeIcon({ icon }: { icon: "system" | "light" | "dark" }) {
  if (icon === "light") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M12 4V2M12 22v-2M4.93 4.93 3.52 3.52M20.48 20.48l-1.41-1.41M4 12H2M22 12h-2M4.93 19.07l-1.41 1.41M20.48 3.52l-1.41 1.41" />
        <circle cx="12" cy="12" r="4" />
      </svg>
    );
  }
  if (icon === "dark") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 7 7 0 1 0 20 15.5Z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <rect height="12" rx="2" width="18" x="3" y="4" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}

export function ThemeControl() {
  const { mounted, setTheme, theme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedTheme = mounted ? theme : "system";
  const selectedOption = options.find((option) => option.value === selectedTheme) ?? options[0]!;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="theme-control" ref={containerRef}>
      {open ? (
        <div className="theme-control__menu" role="menu" aria-label="Appearance options">
          <p className="theme-control__title">Appearance</p>
          <div className="theme-control__options">
        {options.map((option) => (
          <button
            aria-checked={selectedTheme === option.value}
            className="theme-control__option"
            key={option.value}
            onClick={() => {
              setTheme(option.value);
              setOpen(false);
            }}
            role="menuitemradio"
            type="button"
          >
            <span aria-hidden="true">{selectedTheme === option.value ? "✓" : ""}</span>
            <ThemeIcon icon={option.icon} />
            <span>{option.label}</span>
          </button>
        ))}
          </div>
        </div>
      ) : null}
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Change appearance. Current theme: ${selectedOption.label}`}
        className="theme-control__trigger"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <ThemeIcon icon={selectedOption.icon} />
      </button>
      <span className="sr-only">Current theme: {selectedOption.label}</span>
      </div>
  );
}
