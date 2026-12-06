# SafeVoyage — SIH Presentation Content

**Design language:** Formal Smart India Hackathon presentation; clean white and pale-blue canvas, deep teal/forest-green SafeVoyage accents, a thin signal-blue footer, serif headings and Calibri body copy. Use concise cards, clear architecture diagrams, route/grid motifs, and only the semantic safety colours: teal for intelligence, amber for caution, coral for SOS, and dark green for protected actions. Preserve wide margins and high legibility. Reference style font declaration: 参考字体：标题=Times New Roman，正文=Calibri

## Cover

**SafeVoyage**

*Smart Tourist Safety System — connected protection from journey planning to coordinated response*

Smart India Hackathon | Software | Tourism, Mobility & Public Safety

## Slide 1

### Safety fails when critical context stays disconnected

**The problem**

- Travelers can move through unfamiliar terrain without real-time zone awareness, route context, or a direct digital handoff to responders.
- Authorities often receive fragmented SOS, identity, medical, evidence, and location information after valuable response time has passed.
- Conventional travel tools rarely connect prevention, live monitoring, incident evidence, and accountable follow-up in one system.

**Design prompt:** A simple left-to-right “fragmented signals” visual: location, medical context, zone status, and incident report separated by gaps.

## Slide 2

### One safety network links travelers and authorities

**SafeVoyage solution**

- **Tourist portal:** live GPS, safe/caution/red/restricted zones, emergency SOS siren, safety updates, profile/medical data, contacts, helplines, E-FIR, offline packet, and journey planning.
- **Authority portal:** live tourist status, SOS queue, acknowledgement and dispatch controls, geofence authoring, E-FIR/incident review, and responder handoff documents.
- **Shared control plane:** server-enforced role access connects each tourist event to the appropriate Authority workflow without a page refresh.

> **What is unique? — SafeHandoff.** A single accountable loop combines *live location + geofence intelligence + risk guidance + protected identity/medical context + evidence + responder actions*. It moves beyond a panic button into a traceable safety response network.

## Slide 3

### Architecture turns a GPS signal into a coordinated response

**Layered system architecture**

```mermaid
flowchart LR
  T[Tourist Portal\nReact 19] --> API[tRPC APIs\nExpress 4]
  A[Authority Portal\nReact 19] --> API
  T --> MAP[Maps & Directions]
  API --> RISK[Built-in AI Risk Service]
  API --> DB[(TiDB / MySQL\nDrizzle ORM)]
  API --> STORE[S3 Object Storage\nIncident evidence]
  API --> NOTE[In-app / owner notifications]
  DB --> API
  API --> A
```

**Security & reliability by design**

- Managed OAuth and server-side role procedures protect Tourist and Authority access; no local password store is introduced.
- Zod-validated tRPC contracts, append-only identity history, and database-backed SOS/dispatch/E-FIR records support accountability.
- Map fallback, offline safety packet, conservative AI fallback, and reduced-motion controls keep the interface usable under constrained conditions.

## Slide 4

### Every journey follows a prevention-to-response safety loop

**End-to-end workflow**

1. **Prepare:** protected traveler profile, medical/emergency information, preferred language, start and destination.
2. **Plan:** feasible A→B route preview with weather/risk guidance and safe-zone awareness.
3. **Monitor:** GPS updates, four-level geofence checks, safety-update bar, and AI risk assessment.
4. **Escalate:** prominent SOS siren or text incident report with bounded image, video, or audio evidence.
5. **Respond:** Authority receives the live signal, acknowledges/dispatches, reviews E-FIR/evidence, prints a handoff, and can open the device dialler for police control.

**Why this matters:** responders receive actionable context—not only an unverified distress message.

## Slide 5

### An implementation-ready stack, not a concept-only prototype

| Layer | Implemented tools, APIs & libraries |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Radix UI, Framer Motion, React Query, Wouter |
| Backend | Node.js, Express 4, tRPC 11, Zod, SuperJSON, Managed OAuth/JWT session handling |
| Data & evidence | TiDB/MySQL, Drizzle ORM & migrations, S3-compatible object storage with metadata-only database records |
| Intelligence & maps | Google Maps / Directions capability, browser geolocation, built-in AI risk advisory, weather-aware journey guidance |
| Quality & operations | Vitest, 71 automated tests, responsive validation, role-aware APIs, accessible dialogs, reduced-motion support |

**Feasibility:** the release already supports two connected portals, persistent incident records, GPS/geofence state, responsive fallback UI, and deployable web architecture.

## Slide 6

### SafeVoyage scales from a safer journey to stronger local response

**Expected impact**

- **Travelers:** clearer route decisions, location visibility, faster SOS access, and one place for identity, medical, emergency, and evidence information.
- **Authorities:** a prioritised live queue, context-rich handoffs, printable case details, auditable incident records, and controlled responder workflows.
- **Tourism ecosystem:** adaptable zone policies, multilingual readiness, offline safety context, and a foundation for district-scale tourism safety operations.

**Next implementation milestones**

- Integrate authorised SMS/email and police-dispatch providers after government/agency onboarding.
- Add verified local police/health authority directories, multilingual content, and regional evacuation protocols.
- Extend analytics with anonymised risk patterns, response-time dashboards, and governance-approved data retention.

**References:** SafeVoyage implemented project and validation record; Google Maps Platform documentation; React, tRPC, Drizzle ORM, and Vitest documentation.
