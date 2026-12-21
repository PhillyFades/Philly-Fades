import Image from "next/image";
import { logo } from "@/content/site";

export function Logo({
  className = "h-11 w-[4.5rem]",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={logo.src}
      alt={logo.alt}
      width={logo.width}
      height={logo.height}
      sizes="128px"
      className={`object-contain ${className}`}
      priority={priority}
    />
  );
}
