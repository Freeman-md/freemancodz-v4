import Image from "next/image";
import Link from "next/link";
import "./site-wordmark.css";

export function SiteWordmark() {
  return (
    <Link href="/" aria-label="Freeman Madudili home" className="site-wordmark">
      <Image unoptimized src="/images/landing/wordmark.svg" alt="" width={114} height={28} />
    </Link>
  );
}
