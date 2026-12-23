import { HeroHeader } from "@/features/marketing/components/header";
import { HeroSection } from "@/features/marketing/components/hero-section";
import { HeroBackground } from "@/features/marketing/components/hero-background";
import { ScreenshotSection } from "@/features/marketing/components/screenshot-section";
import { FeaturesSection } from "@/features/marketing/components/features-section";
import { AiSection } from "@/features/marketing/components/ai-section";
import { RealtimeSection } from "@/features/marketing/components/realtime-section";
import { HowItWorksSection } from "@/features/marketing/components/how-it-works-section";
import { FaqSection } from "@/features/marketing/components/faq-section";
import { CustomersSection } from "@/features/marketing/components/customers-section";
import { Footer } from "@/features/marketing/components/footer";

export default function Home() {
  return (
    <main className="overflow-hidden">
      <HeroHeader />
      <div className="relative">
        <HeroBackground />
        <HeroSection />
        <ScreenshotSection />
      </div>
      <FeaturesSection />
      <AiSection />
      <RealtimeSection />
      <HowItWorksSection />
      <FaqSection />
      <CustomersSection />
      <Footer />
    </main>
  );
}
