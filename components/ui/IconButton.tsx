"use client";

import clsx from "clsx";

type IconButtonProps = Omit<
  React.ComponentPropsWithoutRef<"button">,
  "type" | "aria-label"
> & {
  src: string;
  alt: string;
};

const IconButton = ({ src, alt, className, children, ...props }: IconButtonProps) => {
  return (
    <button
      type="button"
      aria-label={alt}
      className={clsx("player-icon-button", className)}
      {...props}
    >
      <img src={src} alt="" />
      {children}
    </button>
  );
};

export default IconButton;
