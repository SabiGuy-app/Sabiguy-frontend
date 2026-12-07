import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, ShieldCheck } from "lucide-react";
import BusinessIdentityPrompt from "./BusinessIdentityPrompt";

export default function BusinessSetupBanner({ business, onVerified, servicesPath, vehicleMode = false }) {
  const navigate = useNavigate();
  const [activeSlide, setActiveSlide] = useState(0);
  const [identityOpen, setIdentityOpen] = useState(false);

  if ((business?.ninVerified ?? business?.NinVerified) !== false) return null;

  const slides = [
    {
      title: "Verify your identity",
      description: "Add your NIN and a face photo so customers know they can trust you.",
      action: "Verify now",
      icon: ShieldCheck,
      onAction: () => setIdentityOpen(true),
    },
    {
      title: vehicleMode ? "Add your vehicles" : "Add your services",
      description: vehicleMode
        ? "Add vehicles to your fleet so customers can book you."
        : "Choose the services you offer and set your prices so customers can book you.",
      action: vehicleMode ? "Add vehicles" : "Add services",
      icon: BriefcaseBusiness,
      onAction: () => navigate(servicesPath),
    },
  ];
  const slide = slides[activeSlide];
  const Icon = slide.icon;

  return (
    <>
      <section aria-label="Finish setting up your account" className="flex min-h-[150px] w-full max-w-[470px] flex-col justify-between rounded-lg bg-[#17683C] p-4 text-white shadow-sm sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15"><Icon size={20} /></span>
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase text-white/75">Finish setting up your account</p>
              <h2 className="mt-0.5 text-sm font-semibold">{slide.title}</h2>
              <p className="mt-1 text-xs leading-5 text-white/85">{slide.description}</p>
            </div>
          </div>
          <div className="flex shrink-0 gap-1">
            <button type="button" onClick={() => setActiveSlide((activeSlide + slides.length - 1) % slides.length)} aria-label="Previous setup task" className="rounded p-1 hover:bg-white/10"><ArrowLeft size={15} /></button>
            <button type="button" onClick={() => setActiveSlide((activeSlide + 1) % slides.length)} aria-label="Next setup task" className="rounded p-1 hover:bg-white/10"><ArrowRight size={15} /></button>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex gap-1" aria-label={`Task ${activeSlide + 1} of ${slides.length}`}>
            {slides.map((item, index) => <span key={item.title} className={`h-1.5 rounded-full ${index === activeSlide ? "w-5 bg-white" : "w-1.5 bg-white/40"}`} />)}
          </div>
          <button type="button" onClick={slide.onAction} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#17683C] hover:bg-gray-100">
            {slide.action}<ArrowRight size={14} />
          </button>
        </div>
      </section>
      {identityOpen && (
        <BusinessIdentityPrompt
          business={business}
          onClose={() => { setIdentityOpen(false); onVerified?.(); }}
          onComplete={() => { setIdentityOpen(false); onVerified?.(); }}
        />
      )}
    </>
  );
}
