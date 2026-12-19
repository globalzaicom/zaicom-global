import Image from "next/image";
import Link from "next/link";

export const phone = { href: "tel:+919903584253", label: "+91 99035 84253" };

export function Brand() {
  return (
    <Link
      href="/"
      className="inline-flex shrink-0 items-center gap-2 text-xl font-bold tracking-[-0.045em]"
    >
      <span className="overflow-hidden rounded-[12px] bg-white">
        <Image
          src="/zaicom-logo.svg"
          width={40}
          height={40}
          alt=""
          className="scale-[1.32]"
        />
      </span>
      Zaicom Global
    </Link>
  );
}
