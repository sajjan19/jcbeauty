import type { Metadata } from "next";
import { microneedlingSteps } from "@/lib/content";
import { TreatmentPage } from "../treatment-page";
import { MicroneedlingStory } from "./story";

export const metadata: Metadata = {
  title: "How Microneedling Works",
  description:
    "What happens in a microneedling treatment with Japman Chera in Vancouver: numbing cream, tiny channels, a PDRN or exosome serum, and what to expect afterwards.",
};

export default function MicroneedlingPage() {
  return (
    <TreatmentPage
      title="How microneedling works."
      category="skin"
      pricesLabel="Skin Prices"
      slugs={["microneedling-pdrn", "microneedling-exosomes"]}
      // No skin photos in the gallery yet.
      more={{ href: "/faq#microneedling", label: "Microneedling FAQ" }}
    >
      <MicroneedlingStory steps={microneedlingSteps} />
    </TreatmentPage>
  );
}
