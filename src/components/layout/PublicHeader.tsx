import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** The slim top bar of the public pages off the homepage: the logo, sign in, and a way to start. */
export async function PublicHeader() {
  const tNav = await getTranslations("home.nav");
  const tCommon = await getTranslations("common");

  return (
    <header className="border-b border-border/70 bg-card print:hidden">
      <div className="mx-auto flex h-18 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
          <Image src="/home/logo.webp" alt={tCommon("brandFull")} width={128} height={64} loading="eager" className="h-auto w-28" />
        </Link>
        <div className="flex items-center gap-1">
          <Link href="/login" className="inline-flex h-10 items-center rounded-full px-3 text-sm font-semibold text-mkt-teal-deep hover:bg-mkt-teal-deep/[0.08]">
            {tNav("signIn")}
          </Link>
          <Link href="/register" className="inline-flex h-10 items-center rounded-full bg-gradient-to-br from-primary to-mkt-teal-deep px-4 text-sm font-bold text-white">
            {tNav("cta")}
          </Link>
        </div>
      </div>
    </header>
  );
}
