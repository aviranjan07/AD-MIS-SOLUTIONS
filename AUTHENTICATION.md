# ADSolutions accounts and access

## Sign-in and routing

Use /login for every account. There is no public registration screen or provisioning endpoint. /forgot-password requests a recovery email with a neutral response. /verify-email explains how to complete an invitation. The Supabase SDK handles the email callback. /reset-password needs an authenticated session and accepts matching passwords of at least 12 characters. /profile supports display name and password changes. Route unknown or unapproved portal paths to /access-denied. Configure the web host to serve the Vite entry point on direct navigation.

The client uses VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY and VITE_API_URL. Keep privileged keys exclusively on the server. The SDK stores sessions in sessionStorage for normal password login and localStorage for Remember me. Existing persistent SDK sessions remain readable. Both stores are accessible to scripts on the origin. Protect against XSS and sign out explicitly on shared devices. Logout uses local Supabase scope. Other devices may remain signed in.

AdminPage listens for [Auth events](https://supabase.com/docs/reference/javascript/auth-onauthstatechange), checks the session on protected navigation, rechecks visible pages every minute and on return, and reloads restored pages. Express verifies the bearer token through [getUser](https://supabase.com/docs/reference/javascript/auth-getuser) at GET /api/access/me. Missing or invalid tokens get 401. Unusable profiles get 403. The response carries approved navigation and permissions. UI guards are for presentation. Every protected API must independently check identity, action, tenant and record ownership.

## Policy

server/src/access/policy.js defines role rights, dashboard paths and directory targets. All roles get /profile. Super Admin dashboard access retains the administrator's own identity and permissions. It does not impersonate users.

| Role | Home | Permitted scope |
| --- | --- | --- |
| super_admin | /super-admin | All dashboards, Admin rights, administrator management, audit and settings |
| admin | /admin | CRM, staff, clients, projects, course visibility, reports and non-admin accounts |
| manager | /manager | Department roster, team leads, in-team transfers, follow-ups and team reports |
| employee | /employee | Assigned leads and follow-ups, own activity and permitted project summaries |
| client | /client | Linked projects, milestones, documents, invoices and support |
| student | /student | Available courses, own enrolments, lessons, assessments, notes and progress |

Shared modules use /portal/leads, /portal/team, /portal/projects, /portal/reports, /portal/academy, /portal/settings and /portal/audit. /admin/users is limited to administrators. Search by name or email, filter by role or status, and inspect dates, activity and invitation state. Choose an assignable role and enter name, email and department to simulate an invitation. Edit, disable, enable or request a reset from the account details. The server checks both the current and proposed role, blocks self-management in the directory and protects Super Admin targets. There is no deletion action.

## Live boundaries

An active trusted Auth profile looks like `app_metadata.adsolutions = {"role":"manager","active":true,"department":"Reporting"}`. Only a trusted provisioning service should set it. User-editable metadata supplies display text only. A confirmed email in server ADMIN_EMAILS retains legacy Admin access if the profile is absent. An explicit disabled or malformed profile overrides that fallback. Deleted, banned, anonymous and unconfirmed users are denied. Never authorize from browser roles, query parameters or custom role headers.

The existing CRM middleware separately verifies tokens and retains active staff membership checks for employees and legacy staff. Legacy staff without profiles still require provisioning to enter the central portal. Existing Admin CRM fallback remains available for older API responses. Live CRM depends on existing server capabilities. Other unconnected modules show integration notices. Directory writes are blocked in live mode. No invitation or reset email is sent from the directory. Profile and password forms use Supabase Auth only on explicit submission.

## Local demonstration

Install the client and server dependencies, run npm --prefix client run dev on loopback, then visit /login and choose **Try isolated demo accounts**. Use synthetic details only. The selector provides a five-minute single-use code and fictional accounts, including a disabled example. This is an open simulation with no proof of identity. Never expose the preview service publicly or proxy it to production.

Vite development and preview mount /api/role-demo on loopback. The lab uses HttpOnly SameSite Strict cookies, one current 30-minute session per lab and server memory with two hours of inactivity expiry. Tabs share the lab. Restarting Vite clears it. Invitations create pending entries only. Student assessment scoring is illustrative. Project and team links use fixture mappings. Changing a role does not create new business memberships. The public /workspace and /workspace/client samples use a separate sandbox. /academy remains public self-study. No sample credentials grant live access.

## Pending integration checklist

- [ ] Confirm provider-side public signup is disabled. Verify allowed origins, HTTPS, production callback URLs, email templates, delivery, rate limits and recovery expiry. Test [password recovery](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail) with approved staging accounts.
- [ ] Verify confirmed legacy administrators before rollout. Establish a controlled first Super Admin, audit profile updates, enforce MFA for privileged actions and plan removal of the email fallback.
- [ ] Connect manageUser and directory reads to a server-only Auth administration service. Recheck current and requested roles, enforce unique addresses, redact responses, audit mutations, handle resend and acceptance, and revoke sessions when disabling or changing roles.
- [ ] Map verified user IDs to active staff, teams, client ownership, documents and learning records. Enforce ownership on reads, downloads, mutations, exports and reports. Validate assessments on the server.
- [ ] Integrate durable notifications, activity, settings and audit retention. Verify database permissions and row isolation separately after authorization. Keep pending CRM migrations on hold.
- [ ] Test revoked and expired tokens, recovery links, cross-tab behavior, cross-tenant denial, direct API requests and legacy CRM compatibility in staging. Review XSS protections and session lifetime before release.

## Local verification

From the repository root run the following with dependencies installed. Browser tests need playwright-core resolvable by Node and Microsoft Edge. Build before preview tests. Use an isolated environment with no production credentials.

```sh
npm --prefix client run lint
npm --prefix client run build
node --test server/test/access.cjs server/test/crm.cjs server/test/sandbox.cjs
node --test --test-concurrency=1 server/test/browser.cjs server/test/workspace.cjs server/test/access-browser.cjs server/test/auth-sdk.cjs
git diff --check
```

Tests use local samples or intercepted endpoints. They do not validate production delivery, real Auth configuration or database policies.
