import Link from "next/link";
import { PageHeading } from "@/components/admin/ui";
import { adminPath } from "@/lib/admin/path";

// A deleted or mistyped record stays inside the desk instead of showing the public 404.
export default function AdminNotFound() {
  return (
    <>
      <PageHeading title="Record not found" lede="It may have been deleted, or the link is out of date." />
      <Link href={adminPath("/")} className="text-sm text-sun hover:underline">
        Back to the desk
      </Link>
    </>
  );
}
