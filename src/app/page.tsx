import CtaSection from "@/components/landing/CtaSection";
import FeaturesSection from "@/components/landing/FeaturesSection";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/HeroSection";
import Navbar from "@/components/landing/Navbar";
import SecuritySection from "@/components/landing/SecuritySection";
import WorkflowSection from "@/components/landing/WorkflowSection";

import { isDemoMode } from "@/lib/demo";

export default function HomePage() {
  const demoMode = isDemoMode();
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar demoMode={demoMode} />
      <main>
        <HeroSection demoMode={demoMode} />
        <FeaturesSection />
        <WorkflowSection />
        <SecuritySection />
        <CtaSection demoMode={demoMode} />
      </main>
      <Footer />
    </div>
  );
}
