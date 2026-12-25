// Canonical route and permission policy. Only verified server identities enter here.
const common = ["profile"];
const admin = [
  "users",
  "crm.manage",
  "team.manage",
  "projects.manage",
  "courses.manage",
  "reports",
];
const roles = {
  super_admin: {
    label: "Super Admin",
    home: "/super-admin",
    rights: [...admin, "administrators", "audit", "settings", "all.dashboards"],
  },
  admin: { label: "Admin", home: "/admin", rights: admin },
  manager: {
    label: "Manager",
    home: "/manager",
    rights: ["team.read", "crm.team", "reports"],
  },
  employee: {
    label: "Employee",
    home: "/employee",
    rights: ["crm.own", "projects.summary"],
  },
  client: { label: "Client", home: "/client", rights: ["projects.own"] },
  student: { label: "Student", home: "/student", rights: ["courses.own"] },
};
const modules = [
  ["/admin/users", "User directory", ["users"]],
  ["/portal/leads", "Leads & calendar", ["crm.manage", "crm.team", "crm.own"]],
  ["/portal/team", "Team", ["team.manage", "team.read"]],
  [
    "/portal/projects",
    "Projects",
    ["projects.manage", "projects.own", "projects.summary"],
  ],
  ["/portal/reports", "Reports", ["reports"]],
  ["/portal/academy", "Learning", ["courses.own", "courses.manage"]],
  ["/portal/audit", "Audit log", ["audit"]],
  ["/portal/settings", "System settings", ["settings"]],
  ["/profile", "Profile & security", ["profile"]],
];
const valid = (role) => typeof role === "string" && Object.hasOwn(roles, role);
const can = (user, key) =>
  valid(user?.role) && [...common, ...roles[user.role].rights].includes(key);
function manageable(user, role) {
  return (
    can(user, "users") &&
    valid(role) &&
    role !== "super_admin" &&
    (role !== "admin" || can(user, "administrators"))
  );
}
function describe(user) {
  const role = roles[user.role];
  const dashboards = Object.entries(roles)
    .filter(([key]) => key === user.role || can(user, "all.dashboards"))
    .map(([, r]) => [r.home, r.label + " dashboard"]);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    department: user.department,
    role: user.role,
    label: role.label,
    home: role.home,
    lastLogin: user.lastLogin,
    created: user.created,
    permissions: [...common, ...role.rights],
    routes: [
      ...dashboards,
      ...modules
        .filter(([, , keys]) => keys.some((k) => can(user, k)))
        .map(([path, title]) => [path, title]),
    ],
    choices: can(user, "users")
      ? Object.entries(roles).map(([id, r]) => ({
          id,
          label: r.label,
          assignable: manageable(user, id),
        }))
      : [],
  };
}
function identity(user, emails) {
  if (
    !user?.id ||
    !user.email ||
    user.deleted_at ||
    user.is_anonymous ||
    Date.parse(user.banned_until) > Date.now()
  )
    return null;
  const email = user.email.trim().toLowerCase();
  const profile = user.app_metadata?.adsolutions;
  // An explicit profile takes precedence, including revocation.
  if (
    profile !== undefined &&
    (!valid(profile?.role) || profile.active !== true)
  )
    return null;
  const role = profile?.role || (emails.includes(email) ? "admin" : null);
  if (!valid(role) || !user.email_confirmed_at) return null;
  return {
    id: user.id,
    email,
    role,
    name:
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : email.split("@")[0],
    department:
      typeof profile?.department === "string" ? profile.department : "",
    created: user.created_at,
    lastLogin: user.last_sign_in_at,
  };
}
module.exports = { roles, can, manageable, describe, identity };
