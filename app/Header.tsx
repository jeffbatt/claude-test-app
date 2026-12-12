import Link from "next/link";
import { SHOP } from "@/lib/config";

export default function Header({ current }: { current: "book" | "shop" }) {
  return (
    <>
      <header>
        <div>
          <h1><Link href="/">{SHOP.name}</Link></h1>
          <p>{SHOP.hoursText}</p>
        </div>
        <nav>
          <Link href="/" aria-current={current === "book" ? "page" : undefined}>Book</Link>
          <Link href="/shop" aria-current={current === "shop" ? "page" : undefined}>Shop view</Link>
        </nav>
      </header>
      <div className="pole" aria-hidden="true" />
    </>
  );
}
