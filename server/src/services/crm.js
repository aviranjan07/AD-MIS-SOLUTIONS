const day = (value) =>
  new Date(Date.parse(value) + 19800000).toISOString().slice(0, 10);
const buckets = ["Today", "Upcoming", "Overdue", "Completed"];
function follow(row, now) {
  if (!row.follow_up_date) return row.follow_up_status || "None";
  if (["Converted", "Lost"].includes(row.status)) return "Closed";
  const date = row.follow_up_date;
  if (
    row.follow_up_at
      ? Date.parse(row.follow_up_at) < Date.parse(now)
      : date < day(now)
  )
    return "Overdue";
  return date === day(now) ? "Today" : "Upcoming";
}
function report(rows) {
  const stats = {
    total: rows.length,
    Unassigned: 0,
    ...Object.fromEntries(buckets.map((x) => [x, 0])),
  };
  const charts = {
    status: new Map(),
    service: new Map(),
    daily: new Map(),
    monthly: new Map(),
    owner: new Map(),
    source: new Map(),
  };
  for (const row of rows) {
    const status = row.status || "New";
    stats[status] = (stats[status] || 0) + 1;
    if (!row.assigned_to) stats.Unassigned++;
    if (buckets.includes(row.bucket)) stats[row.bucket]++;
    const date = day(row.created_at);
    const groups = {
      status,
      service: row.service || "Unknown",
      daily: date,
      monthly: date.slice(0, 7),
      owner: row.owner,
    };
    if (row.source) groups.source = row.source;
    for (const [name, label] of Object.entries(groups)) {
      const map = charts[name];
      const entry = map.get(label) || { label, total: 0, converted: 0 };
      entry.total++;
      if (status === "Converted") entry.converted++;
      map.set(label, entry);
    }
  }
  return {
    stats,
    charts: Object.fromEntries(
      Object.entries(charts).map(([key, map]) => [
        key,
        [...map.values()].sort((a, b) =>
          String(a.label).localeCompare(String(b.label)),
        ),
      ]),
    ),
  };
}
const fields = [
  "full_name",
  "email",
  "phone",
  "company_name",
  "service",
  "project_details",
];
function list(rows, query, user, now = new Date().toISOString()) {
  const {
    from,
    to,
    field,
    search = "",
    status,
    service,
    owner,
    bucket,
    sort = "created_at",
    direction,
    page = "1",
  } = query;
  for (const row of rows) row.bucket = follow(row, now);
  const overview = report(rows);
  overview.stats.recent = rows.filter(
    (r) => Date.parse(now) - Date.parse(r.created_at) <= 604800000,
  ).length;
  const term = search.trim().toLowerCase();
  const matches = rows.filter((r) => {
    const date = day(r.created_at);
    return (
      (!from || date >= from) &&
      (!to || date <= to) &&
      (!status || (r.status || "New") === status) &&
      (!service || r.service === service) &&
      (!owner ||
        (owner === "none"
          ? !r.assigned_to
          : r.assigned_to === (owner === "mine" ? user : owner))) &&
      (!bucket || r.bucket === bucket) &&
      (!term ||
        (fields.includes(field) ? [field] : fields).some((k) =>
          r[k]?.toLowerCase().includes(term),
        ))
    );
  });
  const key = [
    "full_name",
    "created_at",
    "status",
    "service",
    "follow_up_at",
    "owner",
  ].includes(sort)
    ? sort
    : "created_at";
  const value = (r) =>
    String(
      key === "follow_up_at"
        ? r.follow_up_at || r.follow_up_date || ""
        : r[key] || "",
    );
  matches.sort(
    (a, b) => value(a).localeCompare(value(b)) * (direction === "asc" ? 1 : -1),
  );
  const start = (Number(page) - 1) * 20;
  return {
    stats: overview.stats,
    services: [...new Set(rows.map((r) => r.service).filter(Boolean))].sort(),
    owners: overview.charts.owner,
    count: matches.length,
    enquiries:
      query.export === "csv" || !query.page
        ? matches
        : matches.slice(start, start + 20),
  };
}
function csv(rows) {
  const keys = [
    "id",
    "full_name",
    "email",
    "company_name",
    "phone",
    "service",
    "status",
    "owner",
    "created_at",
    "follow_up_date",
    "follow_up_at",
    "bucket",
  ];
  const quote = (x) => {
    let s = String(x ?? "");
    if (/^\s*[=+@-]|^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  return [
    keys.join(","),
    ...rows.map((r) => keys.map((k) => quote(r[k])).join(",")),
  ].join("\r\n");
}
module.exports = { list, report, csv, day, follow };
