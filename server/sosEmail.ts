export type EmergencyEmailContact = { name: string; email: string | null };
export type SosEmailInput = { contacts: EmergencyEmailContact[]; touristName: string; latitude: number; longitude: number; timestamp: Date; message?: string | null };
export type SosEmailResult = { status: "configuration_required" | "sent" | "failed"; recipients: number };

const usableValue = (value: string | undefined) => Boolean(value && !value.includes("placeholder") && !value.includes("example"));

/** Sends only after both Resend settings are explicitly configured; otherwise remains a no-op. */
export async function sendSosEmergencyEmails(input: SosEmailInput): Promise<SosEmailResult> {
  const recipients = input.contacts.filter(contact => Boolean(contact.email)).map(contact => ({ email: contact.email as string, name: contact.name }));
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!recipients.length) return { status: "configuration_required", recipients: 0 };
  if (!usableValue(apiKey) || !usableValue(from)) return { status: "configuration_required", recipients: recipients.length };

  const mapUrl = `https://maps.google.com/?q=${input.latitude},${input.longitude}`;
  const timestamp = input.timestamp.toLocaleString("en-GB", { timeZone: "UTC", timeZoneName: "short" });
  const subject = `SOS emergency alert — ${input.touristName}`;
  const html = `<main style="font-family:Arial,sans-serif;max-width:600px"><h2>SafeVoyage SOS emergency alert</h2><p><strong>${input.touristName}</strong> triggered SOS at ${timestamp}.</p><p>${input.message ? `Message: ${input.message}` : "No message was provided."}</p><p><a href="${mapUrl}">Open live location in Maps</a></p><p>Coordinates: ${input.latitude.toFixed(6)}, ${input.longitude.toFixed(6)}</p></main>`;
  try {
    const results = await Promise.all(recipients.map(async recipient => {
      const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [recipient.email], subject, html }) });
      return response.ok;
    }));
    return { status: results.every(Boolean) ? "sent" : "failed", recipients: recipients.length };
  } catch {
    return { status: "failed", recipients: recipients.length };
  }
}
