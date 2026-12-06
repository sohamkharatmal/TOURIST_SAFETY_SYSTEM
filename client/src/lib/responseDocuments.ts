type EmergencyDocument = {
  kind: "SOS Emergency Handoff" | "E-FIR Incident Handoff";
  reference: string;
  travelerName?: string | null;
  travelerEmail?: string | null;
  travelerHandle?: string | null;
  blockchainId?: string | null;
  bloodGroup?: string | null;
  title: string;
  description?: string | null;
  location?: string | null;
  createdAt: Date | string;
  status?: string | null;
};

const safe = (value: unknown) => String(value ?? "—").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[character] || character));

export function printResponseDocument(record: EmergencyDocument) {
  const popup = window.open("", "safevoyage-response-document", "noopener,noreferrer,width=820,height=900");
  if (!popup) return false;
  const issuedAt = new Date().toLocaleString();
  popup.document.write(`<!doctype html><html><head><title>${safe(record.reference)} · SafeVoyage</title><style>body{font-family:Arial,sans-serif;color:#123c31;margin:42px;line-height:1.45}.brand{border-bottom:3px solid #0d7c65;padding-bottom:16px;margin-bottom:24px}.brand h1{margin:0;color:#083f34;font-size:25px}.brand p{margin:5px 0 0;color:#427266;font-size:12px}.badge{display:inline-block;border:1px solid #9dd9c8;background:#e8fbf5;color:#0d5a45;border-radius:99px;padding:4px 9px;font-size:11px;font-weight:bold}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:22px 0}.card{border:1px solid #cfe4dc;border-radius:10px;padding:13px}.label{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#5b8074;font-weight:bold}.value{margin-top:5px;font-weight:600;color:#153e33}.narrative{white-space:pre-wrap;border:1px solid #cfe4dc;border-radius:10px;padding:15px;margin-top:12px;color:#173f34}.footer{margin-top:32px;border-top:1px solid #cfe4dc;padding-top:12px;font-size:11px;color:#5b8074}@media print{body{margin:20px}.no-print{display:none}}</style></head><body><section class="brand"><span class="badge">${safe(record.kind)}</span><h1>SafeVoyage response document</h1><p>Operational handoff prepared ${safe(issuedAt)} · Verify emergency details through official channels before action.</p></section><div class="grid"><div class="card"><div class="label">Reference</div><div class="value">${safe(record.reference)}</div></div><div class="card"><div class="label">Current status</div><div class="value">${safe(record.status)}</div></div><div class="card"><div class="label">Traveler</div><div class="value">${safe(record.travelerName)}${record.travelerHandle ? ` (${safe(record.travelerHandle)})` : ""}</div></div><div class="card"><div class="label">Email</div><div class="value">${safe(record.travelerEmail)}</div></div><div class="card"><div class="label">Identity reference</div><div class="value">${safe(record.blockchainId)}</div></div><div class="card"><div class="label">Blood group</div><div class="value">${safe(record.bloodGroup)}</div></div><div class="card"><div class="label">Reported at</div><div class="value">${safe(new Date(record.createdAt).toLocaleString())}</div></div><div class="card"><div class="label">Location</div><div class="value">${safe(record.location)}</div></div></div><div class="label">${safe(record.title)}</div><div class="narrative">${safe(record.description || "No written description was provided.")}</div><p class="footer">This SafetyVoyage document supports responder coordination and is not a substitute for an official police report, emergency dispatch record, or medical assessment.</p><script>window.onload=()=>window.print()</script></body></html>`);
  popup.document.close();
  return true;
}
