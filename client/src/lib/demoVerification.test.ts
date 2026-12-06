import { describe, expect, it } from "vitest";
import { DEMO_PHONE_VERIFICATION_CODE, isDemoPhoneVerificationCode } from "./demoVerification";

describe("demo phone verification", () => {
  it("accepts only the documented local demonstration code", () => {
    expect(DEMO_PHONE_VERIFICATION_CODE).toBe("12345");
    expect(isDemoPhoneVerificationCode(" 12345 ")).toBe(true);
    expect(isDemoPhoneVerificationCode("12346")).toBe(false);
  });
});
