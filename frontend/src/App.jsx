
import { useEffect, useState } from "react";

import Incidents from "./pages/Incidents";
import Services from "./pages/Services";
import Walkthrough from "./pages/Walkthrough";


import {
  Activity,
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  Cloud,
  FileText,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  TrendingUp,
  Upload,
  RefreshCw,
  Menu,
  X,
} from "lucide-react";

import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router-dom";

import LogExplorer from "./components/LogExplorer (4).jsx";
import DashboardCharts from "./components/DashboardCharts.jsx";// ==========================================
// 1. API CONFIGURATION
// ==========================================

const AWS_API_URL =
  import.meta.env.VITE_AWS_API_URL || "https://p2ye9xicge.execute-api.ap-southeast-2.amazonaws.com";

// ==========================================
// 2. DASHBOARD
// ==========================================

function App({ analysis, loading, error }) {
  const incidents = analysis?.incidents || [];
  const summary = analysis?.summary || {};

  const criticalCount = incidents.filter(
    (item) => item.severity === "CRITICAL"
  ).length;

  const highCount = incidents.filter(
    (item) => item.severity === "HIGH"
  ).length;

  const mediumCount = incidents.filter(
    (item) => item.severity === "MEDIUM"
  ).length;

  const lowCount = incidents.filter(
    (item) => item.severity === "LOW"
  ).length;

  const totalIncidents = incidents.length;

  // API already returns newest incidents first.
  const recentIncidents = incidents;

  return (
    <DashboardLayout>
      <main className="flex-1 p-5 md:p-9">

        {/* HEADER */}
        <header className="flex flex-wrap justify-between items-center gap-4 mb-10">
          <div>
            <h2 className="text-2xl font-bold">
              Dashboard
            </h2>

            <p className="text-slate-400 text-sm mt-1">
              Monitor and investigate application incidents.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button className="p-3 rounded-xl border border-white/10 hover:bg-white/5">
              <Bell size={19} />
            </button>

            <Link
              to="/logs"
              className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 px-4 py-3 rounded-xl text-sm font-medium"
            >
              <Upload size={17} />
              Upload Logs
            </Link>
          </div>
        </header>

        {/* SYSTEM STATUS */}
        <div className="flex items-center gap-2 mb-7 text-sm">
          <span
            className={`h-2 w-2 rounded-full ${
              error ? "bg-red-400" : "bg-emerald-400"
            }`}
          />

          <span className={error ? "text-red-400" : "text-emerald-400"}>
            {error ? "Connection Error" : "System Operational"}
          </span>

          <span className="text-slate-500 ml-2">
            {loading
              ? "Loading AWS data..."
              : analysis?.historical
                ? "Historical data from AWS"
                : analysis
                  ? "Latest AWS analysis results"
                  : "Waiting for log analysis"}
          </span>
        </div>

        {/* LOADING / ERROR */}
        {loading && (
          <div className="mb-6 text-sm text-violet-300">
            <RefreshCw size={15} className="inline animate-spin mr-2" />
            Retrieving saved incidents and upload summaries...
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-red-300 text-sm">
            {error}
          </div>
        )}

        {/* STATISTICS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-9">

          <StatCard
            title="Total Incidents"
            value={analysis ? totalIncidents : "—"}
            change="Detected application incidents"
            icon={<Activity />}
            color="violet"
          />

          <StatCard
            title="Critical Incidents"
            value={analysis ? criticalCount : "—"}
            change="Requires immediate attention"
            icon={<AlertCircle />}
            color="red"
          />

          <StatCard
            title="High Incidents"
            value={analysis ? highCount : "—"}
            change="High-severity incidents"
            icon={<CheckCircle2 />}
            color="green"
          />

          <StatCard
            title="Parsed Logs"
            value={analysis ? summary.parsed_logs ?? 0 : "—"}
            change="Retrieved from saved upload summaries"
            icon={<Clock />}
            color="blue"
          />

        </section>

        {/* MAIN DASHBOARD */}
        <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">

          {/* INCIDENT OVERVIEW */}
          <div className="xl:col-span-2 bg-[#11111c] border border-white/10 rounded-2xl p-6">

            <div className="flex justify-between items-center mb-7">
              <div>
                <h3 className="font-semibold text-lg">
                  Incident Overview
                </h3>

                <p className="text-sm text-slate-500 mt-1">
                  Application monitoring summary
                </p>
              </div>

              <TrendingUp className="text-violet-400" />
            </div>

            <div className="min-h-56">
              {loading ? (
                <div className="h-56 flex items-center justify-center text-slate-400">
                  <RefreshCw size={16} className="animate-spin mr-2" />
                  Loading dashboard information...
                </div>
              ) : (
                <DashboardCharts incidents={incidents} />
              )}
            </div>
          </div>

          {/* SEVERITY DISTRIBUTION */}
          <div className="bg-[#11111c] border border-white/10 rounded-2xl p-6">

            <h3 className="font-semibold text-lg mb-2">
              Incident Severity
            </h3>

            <p className="text-sm text-slate-500 mb-7">
              Actual incident distribution
            </p>

            <SeverityRow
              label="Critical"
              count={criticalCount}
              total={totalIncidents}
              color="bg-red-500"
            />

            <SeverityRow
              label="High"
              count={highCount}
              total={totalIncidents}
              color="bg-orange-500"
            />

            <SeverityRow
              label="Medium"
              count={mediumCount}
              total={totalIncidents}
              color="bg-yellow-500"
            />

            <SeverityRow
              label="Low"
              count={lowCount}
              total={totalIncidents}
              color="bg-emerald-500"
            />

          </div>
        </section>

        {/* RECENT INCIDENTS */}
        <section className="mt-7 bg-[#11111c] border border-white/10 rounded-2xl p-6">

          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="font-semibold text-lg">
                Recent Incidents
              </h3>

              <p className="text-sm text-slate-500 mt-1">
                Latest detected application errors
              </p>
            </div>

            <Link
              to="/incidents"
              className="text-violet-400 text-sm hover:text-violet-300"
            >
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">

              <thead className="text-slate-500 border-b border-white/10">
                <tr>
                  <th className="pb-4">Incident</th>
                  <th className="pb-4">Service</th>
                  <th className="pb-4">Severity</th>
                  <th className="pb-4">Occurrences</th>
                  <th className="pb-4">Date &amp; Time</th>
                  <th className="pb-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">

                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-10 text-center text-slate-500">
                      Loading incidents...
                    </td>
                  </tr>
                ) : recentIncidents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-10 text-center text-slate-500">
                      No incidents found. Upload logs to begin.
                    </td>
                  </tr>
                ) : (
                  recentIncidents.slice(0, 5).map((incident) => (
                    <IncidentRow
                      key={incident.incident_id}
                      name={incident.error_message}
                      service={incident.service}
                      severity={incident.severity}
                      count={incident.occurrence_count}
                      dateTime={incident.last_seen || incident.first_seen}
                      status="Detected"
                    />
                  ))
                )}

              </tbody>
            </table>
          </div>
        </section>

        <footer className="mt-9 text-center text-xs text-slate-600">
          TraceLens © 2026 · AI-powered Incident Intelligence
        </footer>

      </main>
    </DashboardLayout>
  );
}


// ==========================================
// 3. SIDEBAR LAYOUT
// ==========================================

function DashboardLayout({ children }) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { path: "/", label: "Dashboard", icon: LayoutDashboard },
    { path: "/incidents", label: "Incidents", icon: ShieldAlert },
    { path: "/logs", label: "Log Explorer", icon: FileText },
    { path: "/services", label: "Services", icon: Cloud },
  ];

  const navigation = (
    <nav className="space-y-2">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${
              active
                ? "bg-violet-600/20 text-violet-300"
                : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
            }`}
          >
            <Icon size={19} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#09090f] text-slate-100 flex">
      <aside className="hidden md:flex w-64 shrink-0 border-r border-white/10 bg-[#0d0d16] p-6 flex-col">
        <div className="flex items-center gap-3 mb-12">
          <div className="bg-violet-600 p-2 rounded-xl"><Activity size={24} /></div>
          <div>
            <h1 className="text-xl font-bold">TraceLens</h1>
            <p className="text-xs text-slate-500">Incident Intelligence</p>
          </div>
        </div>
        <p className="text-xs text-slate-500 uppercase mb-4">Workspace</p>
        {navigation}
        <div className="mt-auto">
          <div className="flex items-center gap-3 p-3 text-slate-400">
            <Settings size={19} />
            Settings
          </div>
          <p className="text-xs text-slate-600 mt-5">TraceLens v1.0.0</p>
        </div>
      </aside>

      <div className="md:hidden fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-white/10 bg-[#0d0d16] px-4">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-violet-600 p-2"><Activity size={19} /></div>
          <span className="font-bold">TraceLens</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          className="rounded-lg border border-white/10 p-2 text-slate-200 hover:bg-white/5"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={() => setMobileOpen(false)}
          className="md:hidden fixed inset-0 z-30 bg-black/60"
        />
      )}
      <aside className={`md:hidden fixed left-0 top-16 bottom-0 z-40 w-72 max-w-[85vw] border-r border-white/10 bg-[#0d0d16] p-5 transition-transform duration-200 ${
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      }`}>
        <p className="text-xs text-slate-500 uppercase mb-4">Workspace</p>
        {navigation}
        <p className="text-xs text-slate-600 mt-8">TraceLens v1.0.0</p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pt-16 md:pt-0">
        {children}
      </div>
    </div>
  );
}

// ==========================================
// 4. STATISTICS CARD
// ==========================================

function StatCard({ title, value, change, icon, color }) {
  const colors = {
    violet: "text-violet-400 bg-violet-500/10",
    red: "text-red-400 bg-red-500/10",
    green: "text-emerald-400 bg-emerald-500/10",
    blue: "text-blue-400 bg-blue-500/10",
  };

  return (
    <div className="bg-[#11111c] border border-white/10 rounded-2xl p-5">

      <div className="flex justify-between items-center">
        <p className="text-slate-400 text-sm">
          {title}
        </p>

        <div className={`p-2 rounded-xl ${colors[color]}`}>
          {icon}
        </div>
      </div>

      <h3 className="text-3xl font-bold mt-5">
        {value}
      </h3>

      <p className="text-xs text-slate-500 mt-2">
        {change}
      </p>

    </div>
  );
}


// ==========================================
// 5. SEVERITY BAR
// ==========================================

function SeverityRow({ label, count, total, color }) {
  const percentage =
    total > 0 ? (count / total) * 100 : 0;

  return (
    <div className="mb-6">

      <div className="flex justify-between text-sm mb-2">
        <span className="text-slate-300">
          {label}
        </span>

        <span className="text-slate-400">
          {count}
        </span>
      </div>

      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full`}
          style={{ width: `${percentage}%` }}
        />
      </div>

    </div>
  );
}


// ==========================================
// 6. INCIDENT TABLE ROW
// ==========================================

function IncidentRow({ name, service, severity, count, dateTime, status }) {
  const severityColors = {
    CRITICAL: "bg-red-500/10 text-red-400",
    HIGH: "bg-orange-500/10 text-orange-400",
    MEDIUM: "bg-yellow-500/10 text-yellow-400",
    LOW: "bg-emerald-500/10 text-emerald-400",
  };

  return (
    <tr className="text-slate-300">

      <td className="py-5 font-medium">
        {name}
      </td>

      <td className="py-5 text-slate-400">
        {service}
      </td>

      <td className="py-5">
        <span
          className={`px-3 py-1 rounded-full text-xs ${
            severityColors[severity] ||
            "bg-gray-500/10 text-gray-400"
          }`}
        >
          {severity}
        </span>
      </td>

      <td className="py-5">
        {count}
      </td>

      <td className="py-5 text-slate-400 whitespace-nowrap">
        {dateTime || "Timestamp unavailable"}
      </td>

      <td className="py-5 text-slate-400">
        {status}
      </td>

    </tr>
  );
}


// ==========================================
// 7. PLACEHOLDER PAGE
// ==========================================





// ==========================================
// 8. APPLICATION ROUTER
// ==========================================

function AppRouter() {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Retrieve saved data from AWS.
  // This GET request does not upload or parse log files.

  useEffect(() => {
    let cancelled = false;

    const loadDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const [incidentsResponse, uploadsResponse] =
          await Promise.all([
            fetch(`${AWS_API_URL}/incidents`),
            fetch(`${AWS_API_URL}/uploads`),
          ]);

        if (!incidentsResponse.ok || !uploadsResponse.ok) {
          throw new Error("Unable to retrieve dashboard data from AWS.");
        }

        const incidentsData = await incidentsResponse.json();
        const uploadsData = await uploadsResponse.json();

        if (!incidentsData.success || !uploadsData.success) {
          throw new Error("AWS returned an unsuccessful response.");
        }

        if (cancelled) return;

        setAnalysis({
          incidents: incidentsData.incidents || [],

          summary: {
            total_lines: uploadsData.total_lines || 0,
            parsed_logs: uploadsData.total_parsed_logs || 0,
            total_incidents: incidentsData.total_incidents || 0,
          },

          historical: true,
        });

      } catch (err) {
        if (!cancelled) {
          console.error("Dashboard loading error:", err);
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDashboardData();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/walkthrough" element={<Walkthrough />} />


        <Route
          path="/"
          element={
            <App
              analysis={analysis}
              loading={loading}
              error={error}
            />
          }
        />

        <Route
          path="/logs"
          element={
            <DashboardLayout>
              <LogExplorer
                onAnalysis={(data) => {
                  setAnalysis({
                    incidents: data.incidents || [],
                    summary: data.summary || {},
                    historical: false,
                  });
                }}
              />
            </DashboardLayout>
          }
        />

        <Route
  path="/incidents"
  element={
    <DashboardLayout>
      <Incidents />
    </DashboardLayout>
  }
/>

<Route
  path="/services"
  element={
    <DashboardLayout>
      <Services />
    </DashboardLayout>
  }
/>

      </Routes>
    </BrowserRouter>
  );
}

export default AppRouter;
