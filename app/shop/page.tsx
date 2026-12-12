import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import Header from "../Header";
import ClientOnly from "../ClientOnly";
import ShopApp from "./ShopApp";

export const dynamic = "force-dynamic";

export default async function ShopPage() {
  if (!(await isAdmin())) redirect("/login");
  return (
    <>
      <Header current="shop" />
      <main><ClientOnly><ShopApp /></ClientOnly></main>
    </>
  );
}
