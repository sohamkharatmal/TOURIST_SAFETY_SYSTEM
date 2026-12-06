import { afterEach, describe, expect, it, vi } from "vitest";
import { sendSosEmergencyEmails } from "./sosEmail";

const input = { contacts: [{ name: "Emergency contact", email: "family@example.test" }], touristName: "Aarav Tourist", latitude: 28.6139, longitude: 77.209, timestamp: new Date("2026-08-20T06:00:00Z"), message: "Please help" };

describe("sendSosEmergencyEmails", () => {
  const before = { api: process.env.RESEND_API_KEY, from: process.env.RESEND_FROM_EMAIL };
  afterEach(() => { process.env.RESEND_API_KEY = before.api; process.env.RESEND_FROM_EMAIL = before.from; vi.unstubAllGlobals(); });

  it("remains disabled without verified provider settings", async () => {
    delete process.env.RESEND_API_KEY; delete process.env.RESEND_FROM_EMAIL;
    await expect(sendSosEmergencyEmails(input)).resolves.toEqual({ status: "configuration_required", recipients: 1 });
  });

  it("sends an SOS email with a location link after settings are supplied", async () => {
    process.env.RESEND_API_KEY = "re_live_key"; process.env.RESEND_FROM_EMAIL = "SafeVoyage <alerts@safevoyage.test>";
    const fetchMock = vi.fn().mockResolvedValue({ ok: true }); vi.stubGlobal("fetch", fetchMock);
    await expect(sendSosEmergencyEmails(input)).resolves.toEqual({ status: "sent", recipients: 1 });
    expect(fetchMock).toHaveBeenCalledWith("https://api.resend.com/emails", expect.objectContaining({ method: "POST", body: expect.stringContaining("maps.google.com") }));
  });
});
