# Enabling SOS Emergency-Contact Email Delivery

SafeVoyage is **disabled by default** for external emergency-contact email delivery. Every SOS still creates the authority in-app alert, owner notification, and auditable emergency-contact notification record. The email adapter returns `configuration_required` until valid provider credentials are added, so it will not attempt delivery with placeholders.

| Required setting | Expected value | Purpose |
|---|---|---|
| `RESEND_API_KEY` | A live Resend API key beginning with `re_` | Authenticates the server with Resend. |
| `RESEND_FROM_EMAIL` | A Resend-verified sender such as `SafeVoyage <alerts@yourdomain.com>` | Sets the trusted sender shown to emergency contacts. |

Add both values using the project **Settings → Secrets** panel, rather than committing them into source code. The sender domain must already be verified in Resend. After saving the values, run the project test suite and trigger a controlled SOS with a registered emergency contact that has an email address. The message contains the tourist name, UTC timestamp, optional SOS note, coordinates, and a Google Maps location link.

> Treat this as a notification aid, not a substitute for calling local emergency services. Validate delivery, sender reputation, regional consent requirements, and escalation procedures with the operating authority before real-world use.
