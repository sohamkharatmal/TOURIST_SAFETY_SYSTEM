import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { BadgeCheck, ChevronLeft, ClipboardPlus, HeartPulse, KeyRound, ShieldCheck, UserRoundCheck } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

type RegistrationForm = {
  displayName: string;
  travelerHandle: string;
  phone: string;
  address: string;
  bloodGroup: string;
  medicalNotes: string;
  allergies: string;
  language: string;
  otpCode: string;
  emergencyName: string;
  emergencyRelationship: string;
  emergencyPhone: string;
  emergencyEmail: string;
};

const emptyForm: RegistrationForm = {
  displayName: "", travelerHandle: "", phone: "", address: "", bloodGroup: "", medicalNotes: "", allergies: "", language: "English", otpCode: "", emergencyName: "", emergencyRelationship: "", emergencyPhone: "", emergencyEmail: "",
};

export default function TouristRegistration() {
  const { user, loading } = useAuth({ redirectOnUnauthenticated: true });
  const [, navigate] = useLocation();
  const [form, setForm] = useState<RegistrationForm>(emptyForm);
  const status = trpc.tourist.registrationStatus.useQuery(undefined, { enabled: Boolean(user && user.role === "user"), retry: false });
  const complete = trpc.tourist.completeRegistration.useMutation({
    onSuccess: () => {
      toast.success("Traveler registration is complete", { description: "Your verified safety profile is ready for your next journey." });
      navigate("/tourist", { replace: true });
    },
    onError: error => toast.error("Registration needs attention", { description: error.message }),
  });

  useEffect(() => {
    const profile = status.data?.profile;
    if (profile) {
      setForm(current => ({
        ...current,
        displayName: current.displayName || profile.displayName || user?.name || "",
        travelerHandle: current.travelerHandle || profile.travelerHandle || "",
        phone: current.phone || profile.phone || "",
        address: current.address || profile.address || "",
        bloodGroup: current.bloodGroup || profile.bloodGroup || "",
        medicalNotes: current.medicalNotes || profile.medicalNotes || "",
        allergies: current.allergies || profile.allergies || "",
        language: current.language || profile.language || "English",
      }));
    }
  }, [status.data?.profile, user?.name]);

  const isAuthority = user?.role === "admin";
  const ready = useMemo(() => Boolean(form.displayName.trim() && form.travelerHandle.trim() && form.phone.trim() && form.address.trim() && form.otpCode.trim() && form.emergencyName.trim() && form.emergencyRelationship.trim() && form.emergencyPhone.trim()), [form]);
  const update = (field: keyof RegistrationForm, value: string) => setForm(current => ({ ...current, [field]: value }));

  if (loading || !user) return <main className="sv-register-loading">Preparing your protected registration…</main>;
  if (isAuthority) return <main className="sv-register-loading">Authority accounts use the protected Authority entry path. <button onClick={() => navigate("/authority")}>Open Authority portal</button></main>;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ready) {
      toast.error("Complete the required safety details", { description: "Please add your contact details, address, emergency contact, and verification code." });
      return;
    }
    complete.mutate({
      displayName: form.displayName,
      travelerHandle: form.travelerHandle,
      phone: form.phone,
      address: form.address,
      bloodGroup: form.bloodGroup || undefined,
      medicalNotes: form.medicalNotes || undefined,
      allergies: form.allergies || undefined,
      language: form.language,
      otpCode: form.otpCode,
      emergencyContact: { name: form.emergencyName, relationship: form.emergencyRelationship, phone: form.emergencyPhone, email: form.emergencyEmail || undefined },
    });
  };

  return <main className="sv-register">
    <div className="sv-register__backdrop" aria-hidden="true" />
    <header className="sv-register__header"><button type="button" onClick={() => navigate("/")}><ChevronLeft size={17} /> SafeVoyage home</button><div className="sv-register__identity"><ShieldCheck size={18} /><span>Protected traveler onboarding</span></div></header>
    <section className="sv-register__layout">
      <aside className="sv-register__intro">
        <p className="sv-section-label">TRAVELER REGISTRATION</p>
        <h1>Set up the details that matter when every minute counts.</h1>
        <p>Your managed sign-in confirms your identity. This profile securely connects your travel preferences, medical context, and primary emergency contact to the Tourist safety workspace.</p>
        <div className="sv-register__steps" aria-label="Registration steps"><span><i>01</i> Identity is protected</span><span><i>02</i> Safety profile is encrypted in transit</span><span><i>03</i> Phone verification unlocks the workspace</span></div>
        <div className="sv-register__notice"><KeyRound size={19} /><p><b>Demo verification for this prototype</b><br />Enter <code>12345</code> in the verification field. No SMS is sent until a provider is configured.</p></div>
      </aside>
      <form className="sv-register__form" onSubmit={submit}>
        <div className="sv-register__form-head"><div><span className="sv-section-label">PROFILE FORM</span><h2>Traveler safety profile</h2></div><span className="sv-register__signed"><UserRoundCheck size={16} /> {user.name || "Verified account"}</span></div>
        <div className="sv-register__section"><h3><ClipboardPlus size={17} /> Travel identity</h3><div className="sv-register__grid"><Field label="Traveler name" required><Input value={form.displayName} onChange={event => update("displayName", event.target.value)} placeholder="Your preferred full name" autoComplete="name" /></Field><Field label="Traveler handle" required hint="Letters, numbers, _ and -"><Input value={form.travelerHandle} onChange={event => update("travelerHandle", event.target.value.toLowerCase())} placeholder="for example, arya_travels" autoCapitalize="none" /></Field><Field label="Phone number" required><Input value={form.phone} onChange={event => update("phone", event.target.value)} placeholder="+91 00000 00000" inputMode="tel" autoComplete="tel" /></Field><Field label="Verification code" required hint="Demo code: 12345"><Input value={form.otpCode} onChange={event => update("otpCode", event.target.value.replace(/\D/g, "").slice(0, 5))} placeholder="12345" inputMode="numeric" autoComplete="one-time-code" /></Field></div><Field label="Current or home address" required><Textarea value={form.address} onChange={event => update("address", event.target.value)} placeholder="Area, city, state, country" rows={2} autoComplete="street-address" /></Field></div>
        <div className="sv-register__section"><h3><HeartPulse size={17} /> Medical context</h3><div className="sv-register__grid"><Field label="Blood group"><Input value={form.bloodGroup} onChange={event => update("bloodGroup", event.target.value)} placeholder="For example, O+" /><span className="sv-register__optional">Optional</span></Field><Field label="Preferred language"><select value={form.language} onChange={event => update("language", event.target.value)}><option>English</option><option>Hindi</option><option>Marathi</option></select></Field></div><div className="sv-register__grid"><Field label="Medical history or important notes"><Textarea value={form.medicalNotes} onChange={event => update("medicalNotes", event.target.value)} placeholder="Conditions, medication, mobility needs, or 'None'" rows={3} /></Field><Field label="Allergies"><Textarea value={form.allergies} onChange={event => update("allergies", event.target.value)} placeholder="Food, medicines, environmental, or 'None'" rows={3} /></Field></div></div>
        <div className="sv-register__section"><h3><BadgeCheck size={17} /> Primary emergency contact</h3><div className="sv-register__grid"><Field label="Contact name" required><Input value={form.emergencyName} onChange={event => update("emergencyName", event.target.value)} placeholder="Full name" /></Field><Field label="Relationship" required><Input value={form.emergencyRelationship} onChange={event => update("emergencyRelationship", event.target.value)} placeholder="Parent, friend, spouse…" /></Field><Field label="Contact phone" required><Input value={form.emergencyPhone} onChange={event => update("emergencyPhone", event.target.value)} placeholder="+91 00000 00000" inputMode="tel" /></Field><Field label="Contact email"><Input value={form.emergencyEmail} onChange={event => update("emergencyEmail", event.target.value)} placeholder="Optional" type="email" /></Field></div></div>
        <div className="sv-register__submit"><p><ShieldCheck size={16} /> By completing this profile, you make these details available to authorized responders only when safety coordination requires them.</p><Button type="submit" disabled={complete.isPending}>{complete.isPending ? "Securing your profile…" : "Complete traveler registration"}</Button></div>
      </form>
    </section>
  </main>;
}

function Field({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: React.ReactNode }) {
  return <label className="sv-register__field"><span><Label>{label}{required ? <em>Required</em> : null}</Label>{hint ? <small>{hint}</small> : null}</span>{children}</label>;
}
