import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "md" | "lg";

const base =
  "group relative inline-flex select-none items-center justify-center gap-2.5 whitespace-nowrap rounded-full font-semibold tracking-[0.06em] uppercase transition-[transform,background-color,border-color,color,box-shadow] duration-300 ease-cinematic active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

const sizes: Record<ButtonSize, string> = {
  md: "h-11 px-5 text-[0.72rem]",
  lg: "h-12 px-6 text-[0.78rem] sm:h-14 sm:px-7",
};

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-[image:var(--gradient-sunset)] text-abyss shadow-[0_10px_40px_-10px_rgb(255_94_108/0.7)] hover:-translate-y-0.5 hover:shadow-[0_16px_50px_-10px_rgb(255_94_108/0.9)]",
  secondary:
    "border border-ivory/25 bg-ivory/[0.06] text-ivory backdrop-blur-md hover:-translate-y-0.5 hover:border-ivory/60 hover:bg-ivory/[0.12]",
  ghost: "text-ivory/80 hover:text-ivory underline-offset-8 hover:underline decoration-coral",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  className = "",
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return `${base} ${sizes[size]} ${variants[variant]} ${className}`.trim();
}

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  children: ReactNode;
}

/** Link styled as a button (navigation, downloads, external links). */
export function ButtonLink({
  variant,
  size,
  icon,
  className,
  children,
  ...props
}: CommonProps & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={buttonStyles({ variant, size, className })} {...props}>
      <span>{children}</span>
      {icon && (
        <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">
          {icon}
        </span>
      )}
    </a>
  );
}

/** Native button (actions). */
export function Button({
  variant,
  size,
  icon,
  className,
  children,
  type = "button",
  ...props
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonStyles({ variant, size, className })} {...props}>
      <span>{children}</span>
      {icon && (
        <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">
          {icon}
        </span>
      )}
    </button>
  );
}
