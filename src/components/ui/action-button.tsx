"use client";

import Link from "next/link";
import React from "react";

export interface ActionButtonProps {
  label: string;
  href?: string;
  onClick?: () => void;
  direction?: "left" | "right";
  variant?: "primary" | "secondary" | "danger";
  className?: string;
  style?: React.CSSProperties;
  disabled?: boolean;
}

export function ActionButton({
  label,
  href,
  onClick,
  direction = "right",
  variant = "primary",
  className = "",
  style,
  disabled = false,
}: ActionButtonProps) {
  const isLeft = direction === "left";

  const content = (
    <>
      <span
        className={`inline-block transition-opacity duration-300 group-hover:opacity-0 text-center font-medium ${
          isLeft ? "pl-8 pr-3" : "pr-8 pl-3"
        }`}
      >
        {label}
      </span>
      <span
        aria-hidden="true"
        className={`absolute top-0 bottom-0 z-10 grid w-10 place-items-center bg-white/15 dark:bg-white/10 transition-all duration-300 ease-out group-hover:w-full ${
          isLeft ? "left-0" : "right-0"
        }`}
      >
        <svg
          className={`opacity-90 transition-transform duration-300 ${
            isLeft
              ? "group-hover:-translate-x-1"
              : "group-hover:translate-x-1"
          }`}
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {isLeft ? (
            <>
              <path d="m12 19-7-7 7-7" />
              <path d="M19 12H5" />
            </>
          ) : (
            <>
              <path d="m12 5 7 7-7 7" />
              <path d="M5 12h14" />
            </>
          )}
        </svg>
      </span>
    </>
  );

  const baseClasses = `group relative inline-flex items-center justify-center overflow-hidden button button--${variant} ${className}`;
  const combinedStyle: React.CSSProperties = {
    position: "relative",
    overflow: "hidden",
    textDecoration: "none",
    ...style,
  };

  if (href && !disabled) {
    return (
      <Link href={href} className={baseClasses} style={combinedStyle}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={baseClasses}
      style={combinedStyle}
    >
      {content}
    </button>
  );
}

/**
 * Convenience wrapper untuk tombol kembali (panah kiri).
 */
export function BackButton(props: Omit<ActionButtonProps, "direction" | "label"> & { label?: string }) {
  return <ActionButton direction="left" label={props.label ?? "Kembali ke Home"} {...props} />;
}

export default ActionButton;

