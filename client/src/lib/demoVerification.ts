export const DEMO_PHONE_VERIFICATION_CODE = "12345";

export function isDemoPhoneVerificationCode(value: string) {
  return value.trim() === DEMO_PHONE_VERIFICATION_CODE;
}
