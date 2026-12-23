import Image from "next/image";
import Link from "next/link";

type LogoProps = {
  href?: string;
  tone?: "default" | "inverse";
  /** Show only the mark on phones, where the society name needs the space. */
  compactOnPhone?: boolean;
};

export function Logo({ href = "/", tone = "default", compactOnPhone = false }: LogoProps) {
  const inverse = tone === "inverse";
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 text-sm font-semibold tracking-tight ${
        compactOnPhone ? "shrink-0" : "min-w-0"
      } ${
        inverse ? "text-forest-foreground" : "text-foreground"
      }`}
    >
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#071612]"
      >
        <Image
          src="/brand/logo-mark.png"
          alt=""
          width={32}
          height={32}
          className="size-8 object-contain"
        />
      </span>
      <span className={compactOnPhone ? "truncate max-md:sr-only" : "truncate max-[340px]:sr-only"}>HomelyBlock</span>
    </Link>
  );
}
