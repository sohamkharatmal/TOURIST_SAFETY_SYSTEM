// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CalamityReportDialog } from "./CalamityReportDialog";
import { CalamityReportsView } from "./CalamityReportsView";
import { ComprehensiveProfileDialog, IdentityDetailsPanel } from "./TouristProfileDialogs";

afterEach(() => cleanup());

describe("Tourist identity and reporting controls", () => {
  it("provides a scrollable personal-details view and an explicit editing path", () => {
    const onEdit = vi.fn();
    render(<IdentityDetailsPanel onEdit={onEdit} onVerify={vi.fn()} demoPhoneVerified={false} profile={{ displayName: "Soham Kharatmal", phone: "9999999999", bloodGroup: "O+", medicalNotes: "Asthma" }} primaryContact={{ id: 1, name: "Aditi Kharatmal", relationship: "Emergency contact", phone: "8888888888", isPrimary: true }} />);

    const details = screen.getByTestId("identity-detail-scroll");
    expect(details.className).toContain("overflow-y-auto");
    expect(screen.getByText("Scroll to review your saved personal details")).not.toBeNull();
    expect(screen.getByText("Emergency contact name")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Edit & save details" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it("keeps a Save personal details control available after profile fields are filled", async () => {
    const onSubmit = vi.fn();
    render(<ComprehensiveProfileDialog profile={{ displayName: "Soham Kharatmal", phone: "9999999999", dateOfBirth: "2002-04-15", gender: "Male", bloodGroup: "O+", medicalNotes: "Asthma", blockchainId: "SVY-TEST-001" }} primaryContact={{ id: 1, name: "Aditi Kharatmal", relationship: "Emergency contact", phone: "8888888888", isPrimary: true }} documents={{ photoUrl: "https://storage.example/photo", photoFileName: "profile.webp", proofType: "passport", proofFileName: "passport.pdf" }} onClose={vi.fn()} onSubmit={onSubmit} loading={false} />);
    fireEvent.click(screen.getByTestId("save-personal-details"));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ displayName: "Soham Kharatmal", phone: "9999999999", medicalNotes: "Asthma", emergencyContact: { name: "Aditi Kharatmal", phone: "8888888888" } })));
    expect(screen.getByLabelText("Profile photo")).toHaveProperty("required", false);
    expect(screen.getByLabelText("ID proof file")).toHaveProperty("required", false);
    expect(screen.getByTestId("separate-blockchain-id").textContent).toContain("SVY-TEST-001");
    expect(screen.queryByText("Insurance provider")).toBeNull();
  });

  it("offers distinct E-FIR and calamity reporting actions", () => {
    const onAddEfir = vi.fn();
    const onAddCalamity = vi.fn();
    render(<CalamityReportsView reports={[]} onAddEfir={onAddEfir} onAddCalamity={onAddCalamity} />);

    fireEvent.click(screen.getByRole("button", { name: "Add E-FIR" }));
    fireEvent.click(screen.getByRole("button", { name: "Report calamity" }));
    expect(onAddEfir).toHaveBeenCalledTimes(1);
    expect(onAddCalamity).toHaveBeenCalledTimes(1);
    expect(screen.getByText("No reports filed yet")).not.toBeNull();
  });

  it("keeps selected media local for preview and submits it with the incident report", async () => {
    const onSubmit = vi.fn();
    render(<CalamityReportDialog location={{ lat: 19.076, lng: 72.8777 }} onClose={vi.fn()} onSubmit={onSubmit} loading={false} />);

    const photo = new File(["evidence"], "route-photo.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Upload media"), { target: { files: [photo] } });
    expect(await screen.findByAltText("Preview: route-photo.png")).not.toBeNull();
    fireEvent.change(screen.getByPlaceholderText("Short incident title"), { target: { value: "Blocked route" } });
    fireEvent.change(screen.getByPlaceholderText("Describe what you can see, any blocked directions, and immediate risks"), { target: { value: "A fallen tree is blocking the marked road ahead." } });
    fireEvent.click(screen.getByRole("button", { name: "Submit incident report" }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ title: "Blocked route", evidence: [expect.objectContaining({ fileName: "route-photo.png" })] }));
  });

  it("offers a safe upload fallback when live camera permission is unavailable", async () => {
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: vi.fn().mockRejectedValue(new Error("denied")) } });
    render(<CalamityReportDialog location={{ lat: 19.076, lng: 72.8777 }} onClose={vi.fn()} onSubmit={vi.fn()} loading={false} />);

    fireEvent.click(screen.getByRole("button", { name: "Use live camera" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Camera permission was not granted");
    expect(screen.getByLabelText("Upload media")).not.toBeNull();
  });
});
