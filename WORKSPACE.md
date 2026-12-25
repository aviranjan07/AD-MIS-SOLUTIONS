# ADSolutions workspace

## Run locally

Install the locked dependencies in both client and server. Run `npm --prefix client run dev` from the repository root. The Vite dev and preview processes mount the local Express sample API from server/src/sandbox.js. They need the server dependencies but no Supabase or Gemini credentials for the sample. Use localhost in a secure browser context. Use one browser tab throughout a workflow.

| Route | What it uses |
| --- | --- |
| /admin | Existing Supabase authentication, existing Express endpoints and their CRM dependencies. No automatic fallback to samples. |
| /workspace | Synthetic CRM with admin navigation, entry, reports, ownership, follow-ups and timeline. Use Employees to try a read-only staff view. |
| /workspace#projects | Admin side of the sample client portal. A converted lead's details can start a new client project. Use the project-specific preview link to see that client's projects. |
| /workspace/client | Sample Cedar Studio portal with project approvals, revisions, shared text, sample invoices and support threads. |
| /workspace#website | Optional browser measurements and separately labeled fictional charts. Local events are shared within this browser profile. Use Stop and erase to clear them. |
| /academy | Four public short courses. Notes and progress persist on the browser profile. Completion records are unverified self-study downloads. |

Sample identities are selectable personas. The session key and view headers are convenience controls, never authorization for real data. Use fictional input only. Reset sample restores the seeded records for this session. The server discards expired workspaces on subsequent requests after two hours idle. Server restarts clear everything. The public enquiry form, chat and /admin still use the configured live API when opened normally. They are intercepted in automated browser tests.

The production Express app does not mount the sample routes. A plain static distribution cannot serve the sample API. Keep this preview local. Before a public rollout replace the demo adapter with authenticated services and update public preview links. Configure SPA route fallback for direct links. Calendar files contain the lead name and purpose. Timed appointments use a 30-minute calendar entry, date-only entries use all day. Treat exports as sensitive.

## Non-database verification

Run from the project root. The browser checks use Edge and playwright-core available in the Node module path. Use the workspace test after building. All external calls are blocked or mocked in these tests.

```powershell
npm.cmd --prefix client run lint
npm.cmd --prefix client run build
node server/test/sandbox.cjs
node server/test/browser.cjs
node server/test/workspace.cjs
git diff --check
```

## Pending integration checklist

Database work remains on hold. The following items describe future integration and acceptance checks. They do not authorize any changes.

### Environment, identity and access

- [ ] Confirm target identity, authorized staging access, backup and tested recovery. Capture before/after record counts and dates. Preserve current privileges and rollback options.
- [ ] Review outstanding CRM migration compatibility, function ownership, grants, staff eligibility, legacy dates and index performance. Verify browser and backend access separately on staging.
- [ ] Replace sample headers with verified session identity, server-side organization membership and explicit admin, employee, client and learner permissions. Reject data access across organizations, including exports and downloads.
- [ ] Bind employees to existing Auth users. Review account verification, administrator allowlist, invitation, suspension, reactivation, offboarding and access revocation with active sessions. Never switch personas in a live session.
- [ ] Keep all privileged credentials on the server. Restrict origins, rate limits, logging, retention and audit access. Redact request bodies and personal search terms from logs.

### CRM and employee management

- [ ] Connect manual entry, staff profile editing, activation and bulk ownership transfers to approved backend transactions. Make transfer and deactivation atomic and audit every affected lead.
- [ ] Verify public submission, owner visibility, internal notes restrictions, status rollback and timeline actor retention. Cover concurrent edits and duplicate requests.
- [ ] Move large list, date range, export and analytics queries to bounded authorized reads. Reconcile cohort denominators, monthly trends, unassigned totals and employee counts.
- [ ] Load only the requested calendar interval at scale. Check IST boundaries, legacy appointments, cancellation, stale reschedules and duplicate reminders. Decide whether to integrate a mail or calendar provider beyond ICS downloads.

### Client work

- [ ] Map converted leads to verified client organizations, approved contacts and projects. Deduplicate project creation on retry. Preserve client-specific project membership on every operation.
- [ ] Persist project dates, milestone states, reviewer comments, approvals, ticket status, messages and actor timestamps. Decide notification and delivery rules.
- [ ] Connect private document storage, file type and size limits, scanning, signed downloads and expiry. The sample shares text only.
- [ ] Confirm billing currency, invoice identifiers, tax requirements, authorized payment reconciliation and immutable history. Select a payment provider only if online payment is required. Verify signed callbacks and prevent double posting.

### Website analytics and Academy

- [ ] Approve measurement consent, anonymization, event taxonomy, session definitions, source attribution and retention. Implement authorized aggregate reporting, deletion and opt-out across devices. Exclude previews, internal traffic and duplicate submissions.
- [ ] Decide whether to connect a third-party analytics provider. Keep sample events out of all real reports. Validate traffic and enquiry counts against an independently measured period.
- [ ] Connect learner profiles, enrollment, versioned lessons, attempts, notes and completion dates. Define sync and conflict handling for local progress with explicit consent.
- [ ] Verify assessments server-side before issuing any trusted certificate. Decide course publishing permissions and content review. The sample does not issue accredited credentials.

### Release verification

- [ ] Use synthetic staging accounts for each role and two organizations. Verify positive and denied requests, expired sessions, backups, downloads, accessibility and responsive workflows.
- [ ] Verify the existing public site, authenticated admin route, real enquiry API and Gemini integration in an authorized environment. Reconcile cross-module reports after handoff.
- [ ] Remove public demo entry points or explicitly isolate them before release. Document provider configuration and support procedures. Obtain separate approval for any database changes and deployment.
