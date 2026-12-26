import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock3,
  CalendarClock,
  CheckCircle2,
} from "lucide-react";

const API = import.meta.env.VITE_AWS_API_URL || "https://p2ye9xicge.execute-api.ap-southeast-2.amazonaws.com";
const STATUS_OPTIONS = ["OPEN", "INVESTIGATING", "RESOLVED", "IGNORED"];
const STATUS_STYLES = {
  OPEN: "bg-red-500/15 text-red-300 border-red-500/20",
  INVESTIGATING: "bg-amber-500/15 text-amber-300 border-amber-500/20",
  RESOLVED: "bg-emerald-500/15 text-emerald-300 border-emerald-500/20",
  IGNORED: "bg-slate-500/15 text-slate-300 border-slate-500/20",
};

function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [savingStatus, setSavingStatus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    fetch(`${API}/incidents`)
      .then((response) => {
        if (!response.ok) throw new Error(`API error: ${response.status}`);
        return response.json();
      })
      .then((data) => {
        if (active) {
          setIncidents(data.incidents || []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load incidents.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const loadIncidents = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API}/incidents`);
      if (!response.ok) throw new Error(`API error: ${response.status}`);
      const data = await response.json();
      setIncidents(data.incidents || []);
      setSelected(null);
    } catch (err) {
      setError(err.message || "Unable to load incidents.");
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (incident, nextStatus) => {
    if (!incident.incident_id) {
      setError("This incident has no incident_id, so its status cannot be updated.");
      return;
    }
    setSavingStatus(true);
    setError("");
    try {
      const response = await fetch(API + "/incidents/status", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ incident_id: incident.incident_id, status: nextStatus }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Status update failed (" + response.status + ")");
      }
      setIncidents((current) => current.map((item) =>
        item.incident_id === incident.incident_id
          ? { ...item, ...(data.incident || {}), status: nextStatus }
          : item
      ));
    } catch (err) {
      setError(err.message || "Could not save incident status to AWS.");
    } finally {
      setSavingStatus(false);
    }
  };

  const getStatus = (incident) => incident.status || "OPEN";
  const filtered = useMemo(() => incidents.filter((item) => {
    const term = search.toLowerCase();
    const matchesSearch =
      (item.service || "").toLowerCase().includes(term) ||
      (item.error_message || item.message || "").toLowerCase().includes(term);
    const matchesSeverity = severity === "ALL" || item.severity === severity;
    const currentStatus = item.status || "OPEN";
    const matchesStatus = statusFilter === "ALL" || currentStatus === statusFilter;
    return matchesSearch && matchesSeverity && matchesStatus;
  }), [incidents, search, severity, statusFilter]);

  const badge = (value) => ({
    CRITICAL: "bg-red-500/15 text-red-400",
    HIGH: "bg-orange-500/15 text-orange-400",
    MEDIUM: "bg-yellow-500/15 text-yellow-400",
    LOW: "bg-emerald-500/15 text-emerald-400",
  }[value] || "bg-slate-500/15 text-slate-300");

  const counts = STATUS_OPTIONS.reduce((result, value) => {
    result[value] = incidents.filter((item) => getStatus(item) === value).length;
    return result;
  }, {});

  return (
    <main className="flex-1 w-full min-w-0 min-h-screen bg-[#09090f] text-slate-100 p-5 md:p-9">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold">Incident Management</h1>
          <p className="text-slate-400 text-sm mt-1">Investigate errors, follow their timeline, and track response status.</p>
        </div>
        <button onClick={loadIncidents} disabled={loading} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50">
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-6">
        <div className="bg-[#11111c] border border-white/10 rounded-xl p-4"><p className="text-sm text-slate-400">Total incidents</p><p className="text-2xl font-bold mt-1">{incidents.length}</p></div>
        {STATUS_OPTIONS.map((value) => (
          <div key={value} className="bg-[#11111c] border border-white/10 rounded-xl p-4">
            <p className="text-xs text-slate-400">{value[0] + value.slice(1).toLowerCase()}</p>
            <p className="text-2xl font-bold mt-1">{counts[value]}</p>
          </div>
        ))}
      </div>

      <div className="bg-[#11111c] border border-white/10 rounded-2xl p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-slate-500" size={18} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search service or error..." className="w-full bg-[#09090f] border border-white/10 rounded-xl py-3 pl-10 pr-3 outline-none focus:border-violet-500" />
          </div>
          <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="bg-[#09090f] border border-white/10 rounded-xl px-4 py-3">
            <option value="ALL">All severities</option><option value="CRITICAL">Critical</option><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-[#09090f] border border-white/10 rounded-xl px-4 py-3">
            <option value="ALL">All statuses</option>{STATUS_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>

        {loading ? <p className="text-slate-400 py-10 text-center">Loading incidents from AWS...</p>
          : error ? <p className="text-red-400 py-4">{error}</p>
          : filtered.length === 0 ? <p className="text-slate-400 py-10 text-center">No matching incidents found.</p>
          : <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[850px]">
              <thead className="text-slate-500 border-b border-white/10"><tr>
                <th className="pb-4">Service / Error</th><th className="pb-4">Severity</th><th className="pb-4">Occurrences</th><th className="pb-4">Last seen</th><th className="pb-4">Status</th><th className="pb-4">Details</th>
              </tr></thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((item, index) => {
                  const status = getStatus(item);
                  const isSelected = selected === index;
                  return (
                    <>
                      <tr key={item.incident_id || `${item.service}-${index}`} className="text-slate-300">
                        <td className="py-4 pr-4"><p className="font-medium">{item.service || "Unknown"}</p><p className="text-slate-500 text-xs mt-1 max-w-md">{item.error_message || item.message || "No message"}</p></td>
                        <td className="py-4"><span className={`px-3 py-1 rounded-full text-xs ${badge(item.severity)}`}>{item.severity || "UNKNOWN"}</span></td>
                        <td className="py-4">{item.occurrence_count ?? 1}</td>
                        <td className="py-4 text-slate-400 whitespace-nowrap">{formatDate(item.last_seen || item.first_seen)}</td>
                        <td className="py-4"><span className={`px-2.5 py-1 rounded-full border text-xs ${STATUS_STYLES[status] || STATUS_STYLES.OPEN}`}>{status}</span></td>
                        <td className="py-4"><button onClick={() => setSelected(isSelected ? null : index)} className="text-violet-400 flex items-center gap-1">{isSelected ? "Hide" : "Investigate"}{isSelected ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}</button></td>
                      </tr>
                      {isSelected && (
                        <tr>
                          <td colSpan={6} className="px-2 pb-4">
                            <div className="p-5 rounded-xl border border-violet-500/30 bg-violet-500/5">
                              <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
                                <div className="flex items-center gap-2"><AlertTriangle size={18} className="text-orange-400"/><h3 className="font-semibold">Incident Investigation & Timeline</h3></div>
                                <label className="flex items-center gap-2 text-sm text-slate-300">Update status
                                  <select value={status} disabled={savingStatus} onChange={(e) => updateStatus(item, e.target.value)} className="bg-[#09090f] border border-white/10 rounded-lg px-3 py-2 disabled:opacity-50">
                                    {STATUS_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}
                                  </select>
                                </label>
                              </div>
                              <p className="text-sm text-slate-400 mb-1">Error</p><p className="mb-4">{item.error_message || item.message || "Not available"}</p>
                              <p className="text-sm text-slate-400 mb-1">Probable root cause</p><p className="mb-5">{item.probable_root_cause || item.root_cause || "Root-cause explanation is not included in the stored incident record. Review the error and related application logs."}</p>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div className="rounded-lg bg-[#09090f] border border-white/5 p-4"><CalendarClock size={17} className="text-violet-300 mb-2"/><p className="text-xs text-slate-500">First seen in logs</p><p className="text-sm mt-1">{formatDate(item.first_seen)}</p></div>
                                <div className="rounded-lg bg-[#09090f] border border-white/5 p-4"><Clock3 size={17} className="text-violet-300 mb-2"/><p className="text-xs text-slate-500">Last seen in logs</p><p className="text-sm mt-1">{formatDate(item.last_seen)}</p></div>
                                <div className="rounded-lg bg-[#09090f] border border-white/5 p-4"><CheckCircle2 size={17} className="text-emerald-300 mb-2"/><p className="text-xs text-slate-500">Detected by TraceLens</p><p className="text-sm mt-1">{formatDate(item.detected_at)}</p></div>
                              </div>
                              <p className="text-xs text-emerald-300/80 mt-4">Incident status is saved in DynamoDB and is shared across devices.</p>
                              <p className="text-sm text-slate-400 mt-4 mb-1">Related log line numbers</p><p>{Array.isArray(item.line_numbers) ? item.line_numbers.join(", ") : "Not available"}</p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>}

      </div>
    </main>
  );
}
