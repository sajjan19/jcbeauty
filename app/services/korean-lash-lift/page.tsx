import type { Metadata } from "next";
import { gallery, lashLiftSteps } from "@/lib/content";
import { TreatmentPage } from "../treatment-page";
import { LashLiftStory } from "./story";

export const metadata: Metadata = {
  title: "How a Korean Lash Lift Works",
  description:
    "What happens in a Korean lash lift with Japman Chera in Vancouver: your own lashes curled upward and set, an optional tint, and the result.",
};

export default function KoreanLashLiftPage() {
  const result = gallery.find((g) => g.src === "/gallery/korean-lash-lift-v4-after.jpg")!;

  return (
    <TreatmentPage
      title="How a lash lift works."
      category="lashes"
      pricesLabel="Lash Prices"
      slugs={["korean-lash-lift", "korean-lash-lift-tint"]}
    >
      <LashLiftStory
        steps={lashLiftSteps}
        photo={{ src: result.src, alt: result.alt }}
      />
    </TreatmentPage>
  );
}
