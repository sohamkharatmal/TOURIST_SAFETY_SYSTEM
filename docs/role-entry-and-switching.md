# SafeVoyage Role Entry and Account Switching

## Purpose

SafeVoyage has one public entry page and two protected workspaces: the **Tourist Dashboard** and the **Authority Dashboard**. The redesigned landing screen presents both journeys clearly, while the secure account role—not a client-side button—decides which portal opens after sign-in.

> **Security principle:** A Tourist sign-in never grants Authority access, and an Authority sign-in never grants Tourist access merely by changing a URL or clicking a visual selector.

## Entry experience

| Landing option | What the user sees | Secure outcome |
|---|---|---|
| **Tourist access** | Traveler-focused GPS, SOS, route, identity, emergency-contact, E-FIR, language, and offline-briefing cues | An account assigned the `user` role is routed to `/tourist`. |
| **Authority access** | Operations-focused live-location, SOS triage, dispatch, geofence, and E-FIR-review cues | An account assigned the `admin` role is routed to `/authority`. |

The two entry cards intentionally begin the same managed secure sign-in flow. This prevents the interface from falsely implying that someone can choose a privileged role without an account authorized for it. After authentication, the role-aware session destination routes the user to the correct portal.

## Switching portals safely

Within either portal, the account area now states the current access level and presents **Switch account**. This ends the current secure session and returns the person to the sign-in path, where they can authenticate using an account assigned to the other role.

This is the correct portal-switching model for a safety system: it is clear for users, preserves role boundaries, and avoids an insecure client-only “switch role” control. The existing Tourist demo phone-verification flow remains explicitly labelled, accepts demo code `12345`, stores the local demonstration state, and does not change secure login or account roles.

## Language support

The redesigned public entry view includes Hindi and Marathi microcopy alongside English. Tourist language preference remains available in the existing dashboard settings and is stored in the Tourist profile. It does not alter role authorization, GPS sharing, SOS dispatch, or authority monitoring.
