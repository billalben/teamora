import type { Metadata } from "next";
import { AiSection } from "@/features/marketing/components/ai-section";
import { ClosingSection } from "@/features/marketing/components/closing-section";
import { EngineeringSection } from "@/features/marketing/components/engineering-section";
import { FaqSection } from "@/features/marketing/components/faq-section";
import { FeaturesSection } from "@/features/marketing/components/features-section";
import { Footer } from "@/features/marketing/components/footer";
import { Header } from "@/features/marketing/components/header";
import { HeroSection } from "@/features/marketing/components/hero-section";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function LandingPage() {
  return (
    <>
      <Header />
      <main className="overflow-hidden">
        <HeroSection />
        <FeaturesSection />
        <AiSection />
        <EngineeringSection />
        <FaqSection />
        <ClosingSection />
      </main>
      <Footer />
    </>
  );
}
