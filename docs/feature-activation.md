# SafeVoyage Feature Activation Status

SafeVoyage’s built-in traveler and responder workflows are active in the published application. The platform uses the built-in AI service for structured risk guidance, database-backed in-app notifications for traveler and Authority updates, browser geolocation for live GPS sharing, and protected role-aware procedures for SOS and response coordination.

| Capability | Activation status | Operational behavior |
|---|---|---|
| AI safety intelligence | Active | Creates structured risk guidance with weather, crowd, threat, and safety-score signals. If AI is temporarily unavailable, the Tourist Dashboard shows conservative inline guidance and a retry action. |
| In-app safety notifications | Active | Tourist and Authority notification records are persisted, shown in the live update bar, and may be acknowledged. |
| Owner SOS notification | Active | An SOS triggers a project-owner notification alongside the Authority queue and in-app updates. |
| Live GPS and monitoring | Active | Browser GPS updates the Tourist location and Authority live-monitoring context without a page refresh. |
| Geofencing | Active | Safe, Caution, Red, and Restricted areas create entry and exit events and notify the relevant Tourist and Authority users. |
| SOS and rescue workflow | Active | The browser siren, protected SOS confirmation, Authority acknowledgement, rescue-dispatch controls, and resolution state are active. |
| Identity and medical response profile | Active | Tourists may edit responder-facing phone, nationality, blood group, allergies, and medical notes. The blockchain ID and verification hash remain immutable. |
| Journey, weather, and offline map tools | Active | The Journey Planner combines weather-aware safety guidance and zones; offline packets save the latest location and zone context. |
| Emergency contacts, helplines, and E-FIR | Active | Contacts, India helplines, E-FIR submission, and Authority review are available in their respective workspaces. |
| Demo phone verification | Active | The clearly labelled non-SMS demonstration code is **12345**. It does not affect secure login. |

> External emergency-contact email is intentionally disabled at the user’s request. It requires a verified Resend sender and API key before it can send live emails. The existing app continues to create in-app, Authority, and owner safety notifications without that configuration.
