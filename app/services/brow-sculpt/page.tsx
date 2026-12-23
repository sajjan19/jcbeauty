import type { Metadata } from "next";
import { browSculptSteps, gallery } from "@/lib/content";
import { TreatmentPage } from "../treatment-page";
import { BrowSculptStory } from "./story";

export const metadata: Metadata = {
  title: "How a Brow Sculpt Works",
  description:
    "What happens in a brow sculpt with Japman Chera in Vancouver: brows mapped to your face, shaped by threading, an optional tint, and the result.",
};

export default function BrowSculptPage() {
  const result = gallery.find((g) => g.src === "/gallery/brow-sculpt-tint-after.jpg")!;

  return (
    <TreatmentPage
      title="How a brow sculpt works."
      category="brows"
      pricesLabel="Brow Prices"
      slugs={["brow-sculpt", "brow-sculpt-tint"]}
    >
      <BrowSculptStory
        steps={browSculptSteps}
        photo={{ src: result.src, alt: result.alt }}
      />
    </TreatmentPage>
  );
}
