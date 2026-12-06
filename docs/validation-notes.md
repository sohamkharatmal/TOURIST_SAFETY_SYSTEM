# SafeVoyage Validation Notes

## Connected GPS workflow

On 20 August 2026, an authenticated Tourist location update at **28.6139, 77.2090** with **8 m** accuracy was submitted through the protected `tourist.location` workflow. The Authority Portal then displayed the resulting live-traveler record in its authenticated monitoring screen, including the traveler name, coordinate, accuracy, last-update time, status, and an external Maps link.

The Authority live-monitoring source now identifies tracked travelers through verified tourist profiles rather than relying solely on a user’s active portal role. This allows a verified traveler’s safety signal to remain visible when accounts participate in more than one operational context.

## Preview checks

The signed-in Tourist quick-action navigation and the signed-in Authority live-monitoring screen were checked in the managed preview. Both screens had no browser console output after rendering. The map used its same-origin Static Maps fallback while the interactive map continued to reconnect asynchronously, preserving the live-monitoring context.

The authenticated Tourist review also opened the emergency-contact and E-FIR workspaces successfully. Both presented their intended empty states and creation controls without submitting test emergency contacts or incident reports.

The Tourist permissions and offline-safety briefing workspace, as well as the monitored journey-planning workspace, also rendered their location-aware controls correctly in the authenticated preview.

The SOS entry control opened a confirmation dialog that explains the identity, coordinates, and timestamp sent to the Authority desk. The dialog was cancelled without generating a new alert.

The authenticated Authority command center and SOS queue were reviewed successfully. The queue showed the existing dispatched alert with its location, traveler identity, status, resolution control, and external-map link; no responder action was taken during validation.

The Authority geofence editor presented the active restricted zone with its perimeter, coordinates, creation control, and safe deactivation control. The Authority E-FIR review queue also rendered its expected empty state and triage guidance without modifying safety data.

The authenticated Tourist identity workspace displayed the verified SafeVoyage identity, its immutable record hash, and the linked append-only visit-history entry. This completes the final traveler-side portal review.

On the published SafeVoyage domain, the managed secure sign-in flow landed the authenticated Authority account on the Authority Portal. The published command center showed its live command map, a current traveler signal, SOS queue navigation, live-tourist monitoring, geofence editing, E-FIR review, and the responsive operational interface.

After the temporary account-role switch, the same published secure sign-in flow automatically redirected the authenticated account to the Tourist Portal. The published traveler dashboard displayed its GPS map fallback and location state, AI risk intelligence, geofence status, journey planner, identity, emergency-contact and E-FIR navigation, offline-language packet controls, and the accessible Send SOS entry labeled to activate the siren and alert the authority desk.

After the test account was restored to its original Authority role, the published Authority route again rendered the Authority Portal. Its command map, SOS queue, live-tourist monitor, geofence editor, E-FIR review, operational counters, and clear no-signal/no-active-incident fallback states remained available.

On the published Tourist portal, selecting Send SOS opened a protected Emergency Escalation confirmation dialog. It explained that live coordinates, identity record, and alert timestamp would be sent to the authority desk, offered an optional assistance message, and required a separate Send SOS now confirmation. The dialog was opened only for validation and was not confirmed.

The published SOS dialog was then dismissed using Escape, returning focus to the accessible Send SOS control without dispatching an alert. This confirms the post-login animated modal uses a protected, keyboard-accessible cancel path; the project’s motion-policy regression suite also verifies that non-essential motion respects users’ reduced-motion preference.

The restored published Authority portal rendered the Geofence editor with the active restricted-zone record, perimeter and coordinate details, Create geofence control, and guarded deactivation action. No zone configuration was changed during this verification.

On the published Authority portal, Create geofence opened a focused responder dialog with explicit zone-policy inputs and a separate Publish geofence action. Escape dismissed the dialog without creating a zone. Together with the Tourist SOS confirmation test, this gives direct published post-login evidence for the portals’ protected animated dialog entry and keyboard dismissal behavior.

On the published Authority Portal, the new motion preference control changed from "Motion on" to "Motion reduced" and exposed the corresponding accessible label. With that preference active, the geofence editor opened its protected Create geofence dialog successfully; no form was submitted and no safety zone was changed.

The shared portal-shell regression renders the same motion toggle in both Tourist and Authority configurations. It verifies that a user can enable Motion reduced, receives the correct pressed state and visible label, and that the choice persists to both local storage and the document motion-policy attribute. This complements the direct published Authority interaction and protects the identical shared control used by the published Tourist dashboard.

Journey forecast safety guidance uses the public [Open-Meteo Forecast API](https://open-meteo.com/en/docs). The server requests daily minimum and maximum temperature, precipitation probability, wind-gust maximum, and WMO weather code for the traveler-selected date and current route coordinate. The endpoint was checked with the same fields used by the contract; if no forecast is available, the application labels that state rather than inventing weather data.

The shared geofence taxonomy now supports Safe, Caution, Red, and Restricted areas through the database enum, Authority creation dialog, Authority zone legend, Tourist map data, Tourist route briefing, and the traveler-facing caution notice. Caution is deliberately advisory rather than a hard route exclusion; the journey planner gives proceed-carefully guidance while retaining Red and Restricted zones as areas to avoid.

The protected Authority geofence contract has an automated assertion proving that an Authority account can author an advisory `caution` zone, while a Tourist account receives a forbidden response for the same responder-only action. The Tourist route classifier independently verifies that a caution zone produces a named, traveler-facing `Proceed carefully` route badge without entering the hard-exclusion list. A focused Authority display regression also confirms that caution uses its own responder-facing yellow treatment rather than the Safe, Red, or Restricted treatment.

In the final preview under the authenticated Authority account, the command center rendered operational counters, traveler signals, risk cards, and the resilient Static Maps fallback. The map image appeared after asynchronous loading and retained the explicit fallback notice that live monitoring remains active if the interactive map is unavailable. The direct `/tourist` preview request correctly remained in the Authority Portal because the currently authenticated account is an Authority user.

On the published Authority portal, Motion reduced was active while the Geofence editor rendered all four policy labels: Safe, Caution, Red, and Restricted. The protected Create geofence dialog exposed the explicit `Caution zone — proceed carefully` option. It was then dismissed with Escape without creating or changing a live geofence.

For the final published cross-role pass, the authenticated validation account was temporarily switched to the Tourist role **after** sign-in, allowing the protected `/tourist` route to render the Tourist Portal. It displayed a live GPS connection, the Static Maps resilience notice, the four-zone legend including Caution, current restricted-zone status, AI risk intelligence, the essential safety toolkit, and the SOS entry control. Motion reduced remained selected after the fresh secure session. The SOS confirmation was opened without dispatching an alert and safely cancelled; the Authority role was then restored and the same session successfully returned to the published Authority command center, with live traveler signals, map fallback, and Motion reduced still present.

The published-browser flow did not surface query, map, or client failures. A review of the current production server logs found only expected unauthenticated requests during the login transition and no application errors. Historical local Vite HMR reconnect records are retained as development-tooling noise and do not appear in the deployed production flow.

The temporary published Tourist session produced fresh GPS samples for the authenticated traveler at 15:51 UTC, immediately before the restored Authority session showed the traveler signal in the command center. The recent restricted-zone event and SOS record remained visible to both portals. No new SOS was intentionally sent during validation: the published Tourist confirmation was opened and cancelled, while the protected SOS persistence, authority queue, and dispatch contracts are exercised in the release regression suite. The final automated validation passed **47 tests across 19 files**, and the production build completed successfully.

For the user-approved controlled production validation, an Authority created the temporary **Controlled validation caution zone** at `19.0004, 72.8209` with a 100-metre radius and the explicit advisory Caution policy. Its operational note states that it is approved for validation only and must be deactivated after verification. The published Authority editor confirmed the new zone and displayed the live-traveler publication acknowledgement.

The published Tourist portal then entered the temporary caution perimeter with live GPS at `19.0006, 72.8209`. It showed the Caution-zone notice, named the controlled zone in the zone-status list, and recorded **Entered caution zone**. With the user’s approval, the Tourist sent a clearly labelled **Controlled validation alert — no emergency** SOS. The published Authority command center received that alert at 09:31 pm with the same message, increased the active-zone count to two, and displayed the current traveler focus on the command map.

The controlled alert then moved from **new** to **acknowledged** in the published Authority SOS queue, without a rescue dispatch. It was subsequently marked **resolved**, and the temporary caution zone was deactivated from the published Authority editor. A final database-state check confirmed `role = admin` for the validation account, `controlled_sos_status = resolved`, and `controlled_zone_active = 0`. This leaves no active controlled test alert or zone in the operational workspace.

The browser automation surface reports rendered-page interaction outcomes but does not expose the native DevTools Console. Production server-log review and the 47-test regression suite completed without application failures; a direct authenticated DevTools-console inspection remains a separately tracked manual follow-up rather than an inferred result.

The published SafeVoyage **Authority** and **Tourist** routes were then inspected separately through the browser DevTools Protocol after clean navigation. Neither route produced SafeVoyage query, map, tRPC, or runtime exceptions. In both checks, the only two console errors were identical external Amplitude remote-configuration fetch failures, paired with `ERR_BLOCKED_BY_CLIENT` analytics/ping/fetch failures from the browser’s client-side blocking policy. These are third-party telemetry failures and do not affect SafeVoyage authentication, map resilience, GPS, geofence, SOS, or Authority workflows.

## Automated checks

The final verification suite passed **52 tests across 22 files**, including protected Authority caution-geofence authoring, distinct caution-zone display styling, the named caution route briefing, protected live-location and weather fallback contracts, rendered live-signal status coverage, shared Tourist/Authority motion-preference controls, and the local demo-phone-code check. The production bundle also completed successfully.

The Tourist AI safety-scan fallback was revised after the reported unavailable notice. A failed automatic scan now attempts once per dashboard session, shows a stable inline conservative-guidance status, and offers an explicit **Retry AI assessment** action. It does not emit a repeated toast. A rendered Tourist Dashboard regression simulates the real mutation failure callback and verifies the inline status and retry action while asserting that no toast is fired.

After release, the signed-in non-owner Tourist session rendered the published `/tourist` dashboard directly. It showed the live safety-update bar, current inline AI safety guidance with a **Refresh AI assessment** action, and the four-zone map legend. The published Verified identity workspace displayed the distinct editable responder-profile panel. Its editor opened without modifying data and exposed fields for mobile number, nationality, blood group, allergies, and medical/emergency notes, while explicitly preserving the blockchain ID and verification hash as immutable.

The published Tourist dashboard’s AI failure state was then directly verified using a temporary, browser-memory-only block of the Tourist API request. The Safety overview rendered the inline message **“Live AI assessment is temporarily unavailable. Conservative guidance is active; use the retry action when you are ready.”** with a **Retry AI assessment** control. The former floating **AI safety scan unavailable** toast was absent. The block was immediately removed and did not create, modify, or persist any safety record.

## Feature activation audit

The activation audit in `docs/feature-activation.md` confirms that built-in AI risk intelligence, database-backed in-app safety notifications, owner SOS notification, live GPS, four-level geofencing, SOS/rescue coordination, immutable identity, editable response profile, journey/weather guidance, contacts, helplines, E-FIR, and offline packets are active. The required external boundary is deliberate: phone verification remains clearly labelled demo mode with code **12345**, and emergency-contact email remains disabled at the user’s request pending separate Resend credentials. The final activation pass completed with **52 tests across 22 files** and a successful production build.
