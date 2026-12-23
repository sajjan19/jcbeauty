import type { Metadata } from "next";
import Link from "next/link";
import { business, gallery, serviceCategories } from "@/lib/content";
import { PageHeader } from "@/components/page-header";
import { InstagramIcon } from "@/components/icons";
import { GalleryTabs } from "./gallery-tabs";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "Before and after brow, lash and skin work by Japman Chera in Vancouver.",
};

export default function GalleryPage() {
  return (
    <>
      <PageHeader eyebrow="Recent work" title="Before & after.">
        <Link href="/book" className="btn">
          <span className="label-long">Book an Appointment</span>
          <span className="label-short">Book Now</span>
        </Link>
        <a
          href={business.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline"
        >
          <InstagramIcon
            size={16}
            brand
            gradientId="instagram-gradient-gallery"
          />
          <span className="label-long">More on Instagram</span>
          <span className="label-short">Instagram</span>
        </a>
      </PageHeader>

      <section className="section-sm">
        <div className="container">
          <GalleryTabs
            items={gallery}
            categories={serviceCategories.filter((c) =>
              gallery.some((item) => item.category === c.id),
            )}
          />
        </div>
      </section>
    </>
  );
}
