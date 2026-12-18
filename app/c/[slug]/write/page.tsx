import Link from "next/link";
import { notFound } from "next/navigation";
import { WriteForm } from "@/components/WriteForm";
import { defaultVisibility, getCardBySlug } from "@/lib/cards";

export default async function WritePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const card = await getCardBySlug(slug);
  if (!card) notFound();

  return (
    <main className="page" style={{ paddingTop: 24 }}>
      <div className="column">
        <div className="row-between" style={{ marginBottom: 24 }}>
          <Link className="btn-ghost" href={`/c/${card.slug}`}>
            ← Back to the card
          </Link>
          <span className="tag">{card.occasion === "wedding" ? "Wedding" : "Funeral"}</span>
        </div>

        <WriteForm
          slug={card.slug}
          honorees={card.honorees}
          initialVisibility={defaultVisibility(card.occasion)}
        />
      </div>
    </main>
  );
}
