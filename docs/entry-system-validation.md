# SafeVoyage Entry-System Validation

## Release scope

The redesigned entry system presents three intentional routes: **Tourist sign-in**, **Authority sign-in**, and **Tourist registration**. Authentication remains managed by the existing secure identity layer; SafeVoyage does not store local passwords or attempt to replace that identity layer with a home-grown credential system.

| Journey | Validation evidence |
|---|---|
| Tourist registration | `TouristRegistration.test.tsx` renders all required traveler, medical, emergency-contact, language, and verification controls. It completes a representative form with demo code `12345`, asserts the protected mutation payload, and confirms the success handoff to `/tourist`. |
| Demo OTP boundary | `registration.router.test.ts` rejects an invalid OTP without calling persistence and accepts only the labelled demo code `12345` for the current prototype. |
| Authority boundary | `registration.router.test.ts` confirms that Authority accounts cannot query or complete Tourist registration. |
| Role routing and switching | The role-specific entry cards retain server-authorized destinations. The shared portal's **Switch account** control signs out and returns to entry rather than exposing an unauthorized cross-role shortcut. |
| Responsive UI | The new entry page was visually reviewed at desktop and phone widths. The protected Tourist registration screen was reviewed at desktop and phone widths with the validation account role restored afterward. |
| Motion preference | `EntryMotion.test.ts` verifies that landing and registration entrances run only inside `prefers-reduced-motion: no-preference`, while the global reduced-motion override remains in force. |
| Safety preservation | The full suite continues to cover GPS hand-off, four-level geofencing, SOS confirmation and dispatch safeguards, notification behavior, AI fallback behavior, and protected Authority operations. |

## Current verification behavior

> The registration page clearly states that `12345` is a **demo-only verification code** and that no SMS is sent. A real SMS OTP provider is a separate configuration step and must be added before the product is represented as provider-backed phone verification.

## Final test result

The completed release validation passed **62 tests across 27 test files**. The production build completed successfully. The test run intentionally emits the existing simulated LLM-unavailable message while asserting the conservative safety fallback; it is expected test evidence, not a release error.
