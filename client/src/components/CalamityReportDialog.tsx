import { AlertTriangle, Camera, FileAudio, FileVideo, ImageIcon, LocateFixed, Upload, X } from "lucide-react";
import React, { FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export type CalamityCategory = "roadblock" | "broken_bridge" | "landslide" | "flood" | "unsafe_route" | "medical" | "other";
export type CalamitySeverity = "low" | "moderate" | "high" | "critical";
export type IncidentEvidenceDraft = { fileName: string; dataUrl: string };
export type CalamityReportDraft = { title: string; description: string; category: CalamityCategory; severity: CalamitySeverity; locationLabel?: string; evidence?: IncidentEvidenceDraft[] };

const categories: Array<{ value: CalamityCategory; label: string }> = [
  { value: "roadblock", label: "Roadblock" },
  { value: "broken_bridge", label: "Broken bridge" },
  { value: "landslide", label: "Landslide" },
  { value: "flood", label: "Flooding" },
  { value: "unsafe_route", label: "Unsafe route" },
  { value: "medical", label: "Medical concern" },
  { value: "other", label: "Other safety concern" },
];

const evidenceLimits: Record<string, number> = { "image/jpeg": 3, "image/png": 3, "image/webp": 3, "video/mp4": 15, "video/webm": 15, "audio/mpeg": 8, "audio/wav": 10, "audio/ogg": 8, "audio/webm": 8 };
const supportedEvidence = Object.keys(evidenceLimits).join(",");

function evidenceKind(dataUrl: string) {
  if (dataUrl.startsWith("data:video/")) return "video";
  if (dataUrl.startsWith("data:audio/")) return "audio";
  return "image";
}

export function CalamityReportDialog({ location, onClose, onSubmit, loading }: { location: { lat: number; lng: number }; onClose: () => void; onSubmit: (draft: CalamityReportDraft) => void | Promise<void>; loading: boolean }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<CalamityCategory>("roadblock");
  const [severity, setSeverity] = useState<CalamitySeverity>("moderate");
  const [locationLabel, setLocationLabel] = useState("");
  const [evidence, setEvidence] = useState<IncidentEvidenceDraft[]>([]);
  const [evidenceError, setEvidenceError] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOpen(false);
    setCameraStarting(false);
  };

  useEffect(() => () => stopCamera(), []);

  const addFiles = (files?: FileList | File[] | null) => {
    const selected = Array.from(files || []);
    if (!selected.length) return;
    if (evidence.length + selected.length > 3) { setEvidenceError("Attach up to three evidence files per report."); return; }
    const unsupported = selected.find(file => evidenceLimits[file.type] === undefined);
    if (unsupported) { setEvidenceError("Use JPEG, PNG, WebP, MP4, WebM, MP3, WAV, or OGG evidence."); return; }
    const oversized = selected.find(file => file.size > evidenceLimits[file.type] * 1024 * 1024);
    if (oversized) { setEvidenceError(`${oversized.name} exceeds its secure evidence upload limit.`); return; }
    selected.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        setEvidence(current => current.length < 3 ? [...current, { fileName: file.name, dataUrl: String(reader.result) }] : current);
        setEvidenceError("");
      };
      reader.onerror = () => setEvidenceError(`Could not read ${file.name}. Please choose the file again.`);
      reader.readAsDataURL(file);
    });
  };

  const startCamera = async () => {
    if (evidence.length >= 3) { setEvidenceError("Remove an evidence item before capturing another photo."); return; }
    if (!navigator.mediaDevices?.getUserMedia) { setEvidenceError("Live camera is not available in this browser. You can still upload a photo from your device."); return; }
    setCameraStarting(true);
    setEvidenceError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      });
    } catch {
      setEvidenceError("Camera permission was not granted. You can continue by choosing a photo or video from your device.");
    } finally {
      setCameraStarting(false);
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) { setEvidenceError("Camera is still starting. Please wait a moment and try again."); return; }
    const width = Math.min(video.videoWidth, 1600);
    const height = Math.round((width / video.videoWidth) * video.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) { setEvidenceError("The camera image could not be captured. Please upload a photo instead."); return; }
    context.drawImage(video, 0, 0, width, height);
    canvas.toBlob(blob => {
      if (!blob) { setEvidenceError("The camera image could not be captured. Please try again."); return; }
      const captured = new File([blob], `camera-capture-${Date.now()}.jpg`, { type: "image/jpeg" });
      stopCamera();
      addFiles([captured]);
    }, "image/jpeg", 0.84);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await onSubmit({ title, description, category, severity, locationLabel: locationLabel.trim() || undefined, evidence: evidence.length ? evidence : undefined });
  };

  const closeDialog = () => { stopCamera(); onClose(); };

  return <div className="sv-dialog-frame sv-calamity-dialog fixed inset-0 z-[60] grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="calamity-title"><div className="sv-dialog-panel relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl"><button onClick={closeDialog} aria-label="Close incident report" className="absolute right-5 top-5 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100"><X size={18} /></button><div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-700"><AlertTriangle size={22} /></div><p className="mt-4 text-xs font-bold uppercase tracking-[.16em] text-amber-700">Community safety signal</p><h2 id="calamity-title" className="mt-1 font-display text-2xl font-bold text-slate-900">Report an incident</h2><p className="mt-2 text-sm leading-relaxed text-slate-500">Send a written incident report with your live coordinate and optional image, video, or audio evidence to the authority response desk. Use SOS for an immediate threat to life.</p><form className="mt-5 space-y-4" onSubmit={submit}><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold uppercase tracking-[.12em] text-slate-500">Incident type<select value={category} onChange={event => setCategory(event.target.value as CalamityCategory)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium normal-case tracking-normal outline-none focus:border-teal-500">{categories.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label className="text-xs font-bold uppercase tracking-[.12em] text-slate-500">Severity<select value={severity} onChange={event => setSeverity(event.target.value as CalamitySeverity)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium normal-case tracking-normal outline-none focus:border-teal-500"><option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High</option><option value="critical">Critical</option></select></label></div><Input required minLength={4} placeholder="Short incident title" value={title} onChange={event => setTitle(event.target.value)} /><Textarea required minLength={10} className="min-h-28" placeholder="Describe what you can see, any blocked directions, and immediate risks" value={description} onChange={event => setDescription(event.target.value)} /><div className="rounded-2xl border border-teal-100 bg-teal-50 p-4"><div className="flex items-center gap-2 text-teal-900"><LocateFixed size={16} className="text-teal-700" /><p className="text-sm font-bold">Live location attached</p></div><p className="mt-1 font-mono text-xs text-teal-800">{location.lat.toFixed(5)}, {location.lng.toFixed(5)}</p><Input value={locationLabel} onChange={event => setLocationLabel(event.target.value)} className="mt-3 h-10 border-teal-200 bg-white" placeholder="Optional landmark or road name" /></div><section aria-labelledby="incident-evidence-heading" className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 id="incident-evidence-heading" className="text-sm font-bold text-slate-900">Evidence (optional)</h3><p className="mt-1 text-xs leading-relaxed text-slate-500">Attach up to three photos, short videos, or audio notes. Files stay on this device until you submit the report.</p></div><span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-slate-600 shadow-sm">{evidence.length}/3 attached</span></div><div className="mt-4 grid gap-2 sm:grid-cols-2"><label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-teal-200 bg-white px-3 py-3 text-sm font-bold text-teal-800 transition-colors hover:bg-teal-50"><Upload size={16} /> Upload media<input multiple accept={supportedEvidence} onChange={event => { addFiles(event.target.files); event.currentTarget.value = ""; }} className="sr-only" type="file" /></label><Button type="button" onClick={() => void startCamera()} disabled={cameraStarting || evidence.length >= 3} variant="outline" className="h-auto rounded-xl border-slate-200 bg-white py-3 text-slate-800 hover:bg-slate-100"><Camera size={16} /> {cameraStarting ? "Opening camera…" : "Use live camera"}</Button></div>{cameraOpen ? <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-900 p-2"><video ref={videoRef} autoPlay playsInline muted className="max-h-64 w-full rounded-lg object-cover" /><div className="mt-2 flex flex-wrap gap-2"><Button type="button" onClick={capturePhoto} className="rounded-lg bg-teal-600 hover:bg-teal-700"><Camera size={15} /> Capture photo</Button><Button type="button" onClick={stopCamera} variant="outline" className="rounded-lg border-slate-500 bg-transparent text-white hover:bg-white/10 hover:text-white"><X size={15} /> Cancel camera</Button></div></div> : null}{evidence.length ? <div className="mt-3 grid gap-2 sm:grid-cols-3">{evidence.map((file, index) => { const kind = evidenceKind(file.dataUrl); return <article key={`${file.fileName}-${index}`} className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="grid aspect-[4/3] place-items-center bg-slate-100">{kind === "image" ? <img src={file.dataUrl} alt={`Preview: ${file.fileName}`} className="h-full w-full object-cover" /> : kind === "video" ? <video src={file.dataUrl} preload="metadata" muted className="h-full w-full object-cover" /> : <FileAudio size={24} className="text-teal-700" />}</div><div className="flex items-center gap-1.5 px-2 py-2 text-xs font-semibold text-slate-700">{kind === "video" ? <FileVideo size={13} /> : kind === "audio" ? <FileAudio size={13} /> : <ImageIcon size={13} />}<span className="min-w-0 truncate">{file.fileName}</span></div><button type="button" onClick={() => setEvidence(current => current.filter((_, itemIndex) => itemIndex !== index))} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-slate-900/80 text-white opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100" aria-label={`Remove ${file.fileName}`}><X size={14} /></button></article>; })}</div> : null}{evidenceError ? <p role="alert" className="mt-3 text-xs font-semibold text-rose-600">{evidenceError}</p> : null}<p className="mt-3 text-[11px] text-slate-500">Accepted: JPEG, PNG, WebP (3 MB); MP4 or WebM (15 MB); MP3, WAV, OGG, or WebM audio (8–10 MB).</p></section><Button disabled={loading} className="h-11 w-full rounded-xl bg-[#0b2d36] hover:bg-[#10414d]">{loading ? "Submitting incident…" : "Submit incident report"}</Button></form></div></div>;
}
