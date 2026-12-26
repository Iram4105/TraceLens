import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const SEVERITY_COLORS = {
  CRITICAL: "#f87171",
  HIGH: "#fb923c",
  MEDIUM: "#facc15",
  LOW: "#34d399",
  UNKNOWN: "#94a3b8",
};

function Panel({ title, subtitle, children, className = "" }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-white/10 bg-[#11111c] p-4 sm:p-5 ${className}`}>
      <h3 className="font-semibold text-slate-100">{title}</h3>
      <p className="mb-4 mt-1 text-xs text-slate-500">{subtitle}</p>
      {children}
    </section>
  );
}

function EmptyChart({ message }) {
  return (
    <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-white/10 px-4 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}

export default function DashboardCharts({ incidents = [] }) {
  const severityCounts = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((level) => ({
    name: level,
    value: incidents.filter((incident) => String(incident.severity || "").toUpperCase() === level).length,
  })).filter((item) => item.value > 0);

  const serviceCounts = Object.entries(
    incidents.reduce((counts, incident) => {
      const service = incident.service || "Unknown";
      counts[service] = (counts[service] || 0) + 1;
      return counts;
    }, {})
  )
    .map(([service, count]) => ({ service, incidents: count }))
    .sort((a, b) => b.incidents - a.incidents)
    .slice(0, 6);

  const dailyCounts = Object.entries(
    incidents.reduce((counts, incident) => {
      const timestamp = incident.first_seen || incident.last_seen;
      if (!timestamp) return counts;
      const date = new Date(timestamp);
      if (Number.isNaN(date.getTime())) return counts;
      const day = date.toISOString().slice(0, 10);
      counts[day] = (counts[day] || 0) + 1;
      return counts;
    }, {})
  )
    .map(([date, count]) => ({
      date: new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      incidents: count,
      sortDate: date,
    }))
    .sort((a, b) => a.sortDate.localeCompare(b.sortDate))
    .map(({ date, incidents: count }) => ({ date, incidents: count }));

  if (incidents.length === 0) {
    return <EmptyChart message="No incident data yet. Upload a log file to populate dashboard analytics." />;
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Panel title="Incident trend" subtitle="Incidents grouped by first-seen date">
        {dailyCounts.length > 0 ? (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyCounts} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="#ffffff12" strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "#171725", border: "1px solid #ffffff20", borderRadius: 10, color: "#e2e8f0" }} />
                <Line type="monotone" dataKey="incidents" name="Incidents" stroke="#a78bfa" strokeWidth={3} dot={{ r: 3, fill: "#a78bfa" }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyChart message="Incident timestamps are unavailable, so a date-based trend cannot be displayed yet." />
        )}
      </Panel>

      <Panel title="Severity distribution" subtitle="Share of incidents by current severity">
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={severityCounts} dataKey="value" nameKey="name" cx="50%" cy="48%" innerRadius={52} outerRadius={82} paddingAngle={3}>
                {severityCounts.map((entry) => <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name] || SEVERITY_COLORS.UNKNOWN} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "#171725", border: "1px solid #ffffff20", borderRadius: 10, color: "#e2e8f0" }} />
              <Legend verticalAlign="bottom" height={28} formatter={(value) => <span className="text-xs text-slate-400">{value}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <Panel title="Incidents by service" subtitle="Top services by number of detected incidents" className="lg:col-span-2">
        {serviceCounts.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={serviceCounts} layout="vertical" margin={{ top: 4, right: 16, left: 12, bottom: 4 }}>
                <CartesianGrid stroke="#ffffff12" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="service" width={105} tick={{ fill: "#cbd5e1", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "#171725", border: "1px solid #ffffff20", borderRadius: 10, color: "#e2e8f0" }} />
                <Bar dataKey="incidents" name="Incidents" fill="#8b5cf6" radius={[0, 6, 6, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyChart message="No service information is available." />
        )}
      </Panel>
    </div>
  );
}
