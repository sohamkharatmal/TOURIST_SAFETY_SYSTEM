import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { ArrowRight, BadgeCheck, BellRing, BrainCircuit, Building2, ChevronRight, Compass, Languages, LocateFixed, LockKeyhole, Mountain, RadioTower, ShieldCheck, Siren, Sparkles, UserPlus } from "lucide-react";
import React, { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "wouter";

type Language = "en" | "hi" | "mr";
type LandingCopy = { eyebrow: string; headline: ReactNode; description: string; access: string; roleNote: string; traveler: string; authority: string; register: string; travelerDetail: string; authorityDetail: string; registerDetail: string; learn: string };

const copy: Record<Language, LandingCopy> = {
  en: { eyebrow: "Connected protection for every trail", headline: <>Leave with wonder.<br /><em>Return with confidence.</em></>, description: "SafeVoyage keeps travelers, families, and response teams connected through location intelligence, protective zones, and calm emergency coordination.", access: "Choose your secure entry", roleNote: "Tourist and Authority routes are protected by your verified account role.", traveler: "Tourist sign in", authority: "Authority sign in", register: "Create traveler profile", travelerDetail: "Return to your journey, alerts, and safety tools.", authorityDetail: "Open the protected response workspace.", registerDetail: "Set up your medical and emergency profile first.", learn: "Explore the safety network" },
  hi: { eyebrow: "हर यात्रा के लिए जुड़ी हुई सुरक्षा", headline: <>निश्चिंत होकर चलें।<br /><em>विश्वास के साथ लौटें।</em></>, description: "SafeVoyage लोकेशन इंटेलिजेंस, सुरक्षा क्षेत्रों और आपातकालीन समन्वय के माध्यम से यात्रियों और सुरक्षा दल को जोड़े रखता है।", access: "सुरक्षित प्रवेश चुनें", roleNote: "पर्यटक और अथॉरिटी मार्ग आपके सत्यापित खाते की भूमिका से सुरक्षित हैं।", traveler: "पर्यटक साइन इन", authority: "अथॉरिटी साइन इन", register: "ट्रैवलर प्रोफाइल बनाएं", travelerDetail: "अपनी यात्रा, अलर्ट और सुरक्षा टूल पर लौटें।", authorityDetail: "सुरक्षित रिस्पॉन्स वर्कस्पेस खोलें।", registerDetail: "पहले अपनी मेडिकल और इमरजेंसी प्रोफाइल बनाएं।", learn: "सुरक्षा नेटवर्क देखें" },
  mr: { eyebrow: "प्रत्येक प्रवासासाठी जोडलेली सुरक्षा", headline: <>मनमोकळे फिरा.<br /><em>विश्वासाने परत या.</em></>, description: "SafeVoyage स्थान-आधारित बुद्धिमत्ता, सुरक्षित क्षेत्रे आणि आपत्कालीन समन्वयाद्वारे प्रवासी व मदत पथकांना जोडून ठेवते.", access: "सुरक्षित प्रवेश निवडा", roleNote: "प्रवासी आणि प्राधिकरण मार्ग तुमच्या सत्यापित खाते भूमिकेमुळे सुरक्षित आहेत।", traveler: "प्रवासी साइन इन", authority: "प्राधिकरण साइन इन", register: "प्रवासी प्रोफाइल तयार करा", travelerDetail: "तुमचा प्रवास, सूचना आणि सुरक्षा साधनांमध्ये परत जा।", authorityDetail: "सुरक्षित प्रतिसाद कार्यक्षेत्र उघडा।", registerDetail: "आधी वैद्यकीय व आपत्कालीन प्रोफाइल तयार करा।", learn: "सुरक्षा नेटवर्क पाहा" },
};

const languages: Array<{ id: Language; label: string }> = [{ id: "en", label: "EN" }, { id: "hi", label: "हिं" }, { id: "mr", label: "म" }];

export default function Home() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const [language, setLanguage] = useState<Language>("en");
  const destination = trpc.session.destination.useQuery(undefined, { enabled: Boolean(user) });
  const text = copy[language];

  useEffect(() => {
    if (!destination.data?.path) return;
    const intent = localStorage.getItem("safevoyage-entry-intent");
    if (intent === "register" && destination.data.role === "user") {
      localStorage.removeItem("safevoyage-entry-intent");
      navigate("/register", { replace: true });
      return;
    }
    localStorage.removeItem("safevoyage-entry-intent");
    navigate(destination.data.path, { replace: true });
  }, [destination.data?.path, destination.data?.role, navigate]);
  const secureEntry = (intent: "tourist" | "authority" | "register") => {
    localStorage.setItem("safevoyage-entry-intent", intent);
    startLogin();
  };

  return <div className="sv-landing">
    <div className="sv-landing__grain" aria-hidden="true" />
    <header className="sv-landing__header">
      <a href="/" className="sv-brand" aria-label="SafeVoyage home"><span className="sv-brand__mark"><ShieldCheck size={20} strokeWidth={2.5} /></span><span><strong>SafeVoyage</strong><small>SAFETY NETWORK</small></span></a>
      <div className="flex items-center gap-2 sm:gap-3"><div className="sv-language" aria-label="Choose landing page language"><Languages size={14} aria-hidden="true" />{languages.map(item => <button key={item.id} type="button" aria-pressed={language === item.id} onClick={() => setLanguage(item.id)}>{item.label}</button>)}</div><span className="sv-live-chip"><span /> SYSTEM READY</span></div>
    </header>
    <main>
      <section className="sv-hero">
        <div className="sv-hero__copy"><p className="sv-kicker"><Sparkles size={14} /> {text.eyebrow}</p><h1>{text.headline}</h1><p className="sv-hero__description">{text.description}</p><div className="sv-proof-row" aria-label="Core safety services"><span><LocateFixed size={15} /> Live location</span><span><Siren size={15} /> SOS response</span><span><BrainCircuit size={15} /> AI guidance</span></div><a className="sv-text-link" href="#safety-network">{text.learn} <ArrowRight size={16} /></a></div>
        <div className="sv-hero__visual sv-hero__visual--immersive" data-testid="immersive-climber-visual"><div className="sv-scene__contours" aria-hidden="true" /><div className="sv-scene__aurora" aria-hidden="true" /><img className="sv-hero__image" src="/manus-storage/safevoyage-3d-climber-cover_783dee1d.jpg" alt="A climber ascending a mountain ridge at dawn" /><div className="sv-visual__wash" aria-hidden="true" /><div className="sv-scene__depth" aria-hidden="true" /><div className="sv-scene__orbit" aria-hidden="true"><span /><span /><span /></div><div className="sv-route-stamp"><span><RadioTower size={16} /></span><div><b>Journey signal active</b><small>Safety network on standby</small></div></div><div className="sv-altitude-tag"><Mountain size={15} /> 2,580 m <i /></div><div className="sv-scene__coordinate" aria-hidden="true"><i /><span>72° E</span><span>19° N</span></div></div>
      </section>
      <section className="sv-entry" aria-labelledby="secure-entry-title"><div className="sv-entry__intro"><p className="sv-section-label">SECURE ACCESS</p><h2 id="secure-entry-title">{text.access}</h2><p>{text.roleNote}</p></div><div className="sv-role-grid sv-role-grid--three"><button className="sv-role-card sv-role-card--tourist" type="button" onClick={() => secureEntry("tourist")} disabled={loading}><span className="sv-role-card__icon"><Compass size={22} /></span><span className="sv-role-card__body"><b>{text.traveler}</b><small>{text.travelerDetail}</small></span><ChevronRight size={19} /></button><button className="sv-role-card sv-role-card--authority" type="button" onClick={() => secureEntry("authority")} disabled={loading}><span className="sv-role-card__icon"><Building2 size={22} /></span><span className="sv-role-card__body"><b>{text.authority}</b><small>{text.authorityDetail}</small></span><ChevronRight size={19} /></button><button className="sv-role-card sv-role-card--register" type="button" onClick={() => secureEntry("register")} disabled={loading}><span className="sv-role-card__icon"><UserPlus size={22} /></span><span className="sv-role-card__body"><b>{text.register}</b><small>{text.registerDetail}</small></span><ChevronRight size={19} /></button></div><div className="sv-entry__trust"><LockKeyhole size={15} /> {loading ? "Opening secure sign-in…" : "Protected account access · Role-aware dashboard routing · Demo phone verification uses code 12345"}</div></section>
      <section id="safety-network" className="sv-network"><div className="sv-network__title"><p className="sv-section-label">WHY SAFEVOYAGE</p><h2>A calm network behind every adventure.</h2></div><div className="sv-feature-grid"><SafetyFeature number="01" icon={LocateFixed} title="Aware in real time" description="GPS tracking and four-level geofencing keep the right people informed when a journey changes." /><SafetyFeature number="02" icon={Siren} title="Ready when it matters" description="A protected SOS flow activates an audible siren and routes the incident to the Authority response queue." /><SafetyFeature number="03" icon={BellRing} title="Designed to stay connected" description="In-app alerts, journey intelligence, identity information, E-FIR, contacts, and offline safety packets stay together." /></div></section>
      <section className="sv-network-map" aria-labelledby="network-map-title"><div className="sv-network-map__copy"><p className="sv-section-label">SAFETY NETWORK</p><h2 id="network-map-title">Every signal has a clear place to go.</h2><p>Tourist location sharing, protective zones, and Authority coordination are organised into one connected safety picture.</p><div className="sv-network-map__legend" aria-label="Safety network legend"><span><i className="is-teal" /> Location</span><span><i className="is-gold" /> Protected zone</span><span><i className="is-coral" /> Journey update</span></div></div><div className="sv-network-map__board" aria-label="Illustration of the connected safety network"><div className="sv-network-map__route" aria-hidden="true" /><span className="sv-network-map__pin sv-network-map__pin--start"><Compass size={16} /></span><span className="sv-network-map__pin sv-network-map__pin--zone"><LocateFixed size={16} /></span><span className="sv-network-map__pin sv-network-map__pin--signal"><RadioTower size={16} /></span><article className="sv-network-map__info"><span className="sv-network-map__info-icon"><RadioTower size={17} /></span><div><strong>Connected safety view</strong><small>Location intelligence and zone context stay together.</small></div></article></div></section>
      <section className="sv-risk-band" aria-labelledby="risk-band-title"><div className="sv-risk-band__copy"><p className="sv-section-label">AI RISK GUIDANCE</p><h2 id="risk-band-title">Plan with clarity. Move with confidence.</h2><p>Risk guidance brings route context, weather conditions, and zone signals into the journey plan before a traveler needs to make a decision.</p><a className="sv-risk-band__link" href="#secure-entry-title">Open your safety workspace <ArrowRight size={16} /></a></div><div className="sv-risk-band__cards"><article><span className="sv-risk-band__icon"><BrainCircuit size={20} /></span><strong>Route context</strong><p>Review safer travel guidance before setting out.</p></article><article><span className="sv-risk-band__icon"><BellRing size={20} /></span><strong>Signal-aware alerts</strong><p>Keep relevant updates close to the journey.</p></article></div></section>
      <section className="sv-cta-band" aria-labelledby="cta-title"><div><p className="sv-section-label">READY WHEN YOU ARE</p><h2 id="cta-title">A calmer way to stay connected on the move.</h2><p>Choose the secure entry that matches your verified role.</p></div><a href="#secure-entry-title">Choose secure access <ArrowRight size={17} /></a></section>
    </main>
    <footer className="sv-landing__footer"><span>SafeVoyage · Smart Tourist Safety System</span><span><BadgeCheck size={15} /> Verified safety records</span></footer>
  </div>;
}

function SafetyFeature({ number, icon: Icon, title, description }: { number: string; icon: typeof ShieldCheck; title: string; description: string }) { return <article className="sv-feature"><span className="sv-feature__number">{number}</span><div className="sv-feature__icon"><Icon size={20} /></div><h3>{title}</h3><p>{description}</p></article>; }
