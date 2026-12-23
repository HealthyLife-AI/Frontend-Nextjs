import { jsonLd } from "@/lib/structuredData";

/** Structured data for search engines; nothing is shown. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
