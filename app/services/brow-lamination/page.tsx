import type { Metadata } from "next";
import { gallery, laminationSteps } from "@/lib/content";
import { TreatmentPage } from "../treatment-page";
import { LaminationStory } from "./story";

export const metadata: Metadata = {
  title: "How Brow Lamination Works",
  description:
    "What happens in a brow lamination with Japman Chera in Vancouver: hairs lifted and set, strays tidied by threading, and the result.",
};

export default function BrowLaminationPage() {
  const result = gallery.find((g) => g.src === "/gallery/brow-lamination-after.jpg")!;

  return (
    <TreatmentPage
      title="How brow lamination works."
      category="brows"
      pricesLabel="Brow Prices"
      slugs={["brow-lamination", "brow-lamination-tint"]}
    >
      <LaminationStory
        steps={laminationSteps}
        photo={{ src: result.src, alt: result.alt }}
      />
    </TreatmentPage>
  );
}
