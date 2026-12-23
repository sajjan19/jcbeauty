import type { Metadata } from "next";
import { nanoInfusionSteps } from "@/lib/content";
import { TreatmentPage } from "../treatment-page";
import { NanoInfusionStory } from "./story";

export const metadata: Metadata = {
  title: "How Nano Infusion Works",
  description:
    "What happens in a nano infusion with Japman Chera in Vancouver: a PDRN or exosome serum pressed gently into the skin's surface, with no needles.",
};

export default function NanoInfusionPage() {
  return (
    <TreatmentPage
      title="How nano infusion works."
      category="skin"
      pricesLabel="Skin Prices"
      slugs={["nano-infusion-pdrn", "nano-infusion-exosomes"]}
      // No skin photos in the gallery yet.
      more={{ href: "/faq#nano-infusion", label: "Nano infusion FAQ" }}
    >
      <NanoInfusionStory steps={nanoInfusionSteps} />
    </TreatmentPage>
  );
}
