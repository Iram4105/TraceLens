
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const API = import.meta.env.VITE_AWS_API_URL || "https://p2ye9xicge.execute-api.ap-southeast-2.amazonaws.com";

export default function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("ALL");
  const [selected, setSelected] = useState(null);

  // Initial API request
  useEffect(() => {
    let active = true;

    fetch(`${API}/incidents`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }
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

    return () => {
      active = false;
    };
  }, []);

  // Refresh API data when the button is clicked
  const loadIncidents = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/incidents`);

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      setIncidents(data.incidents || []);
      setSelected(null);
    } catch (err) {
      setError(err.message || "Unable to load incidents.");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return incidents.filter((item) => {
      const term = search.toLowerCase();

      const matchesSearch =
        (item.service || "").toLowerCase().includes(term) ||
        (item.error_message || item.message || "")
          .toLowerCase()
          .includes(term);

      const matchesSeverity =
        severity === "ALL" || item.severity === severity;

      return matchesSearch && matchesSeverity;
    });
  }, [incidents, search, severity]);

  const badge = (value) => {
    const styles = {
      CRITICAL: "bg-red-500/15 text-red-400",
      HIGH: "bg-orange-500/15 text-orange-400",
      MEDIUM: "bg-yellow-500/15 text-yellow-400",
      LOW: "bg-emerald-500/15 text-emerald-400",
    };

    return styles[value] || "bg-slate-500/15 text-slate-300";
  };

  return (
    <main className="flex-1 w-full min-w-0 min-h-screen bg-[#09090f] text-slate-100 p-5 md:p-9">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold">Incident Management</h1>
          <p className="text-slate-400 text-sm mt-1">
            Investigate application errors stored in AWS DynamoDB.
          </p>
        </div>

        <button
          onClick={loadIncidents}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[
          ["Total Incidents", incidents.length],
          [
            "Critical",
            incidents.filter((x) => x.severity === "CRITICAL").length,
          ],
          ["High", incidents.filter((x) => x.severity === "HIGH").length],
        ].map(([label, value]) => (
          <div
            key={label}
            className="bg-[#11111c] border border-white/10 rounded-xl p-5"
          >
            <p className="text-sm text-slate-400">{label}</p>
            <p className="text-3xl font-bold mt-2">{value}</p>
          </div>
        ))}
      </div>

      <div className="bg-[#11111c] border border-white/10 rounded-2xl p-5">
        <div className="flex flex-col md:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-3 text-slate-500"
              size={18}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search service or error..."
              className="w-full bg-[#09090f] border border-white/10 rounded-xl py-3 pl-10 pr-3 outline-none focus:border-violet-500"
            />
          </div>

          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="bg-[#09090f] border border-white/10 rounded-xl px-4 py-3"
          >
            <option value="ALL">All severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        {loading ? (
          <p className="text-slate-400 py-10 text-center">
            Loading incidents from AWS...
          </p>
        ) : error ? (
          <p className="text-red-400 py-10 text-center">{error}</p>
        ) : filtered.length === 0 ? (
          <p className="text-slate-400 py-10 text-center">
            No matching incidents found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-slate-500 border-b border-white/10">
                <tr>
                  <th className="pb-4">Service</th>
                  <th className="pb-4">Error</th>
                  <th className="pb-4">Severity</th>
                  <th className="pb-4">Occurrences</th>
                  <th className="pb-4">Details</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {filtered.map((item, index) => (
                  <tr
                    key={item.incident_id || `${item.service}-${index}`}
                    className="text-slate-300"
                  >
                    <td className="py-4">{item.service || "Unknown"}</td>
                    <td className="py-4 min-w-56">
                      {item.error_message || item.message || "No message"}
                    </td>
                    <td className="py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs ${badge(
                          item.severity
                        )}`}
                      >
                        {item.severity || "UNKNOWN"}
                      </span>
                    </td>
                    <td className="py-4">
                      {item.occurrence_count ?? 1}
                    </td>
                    <td className="py-4">
                      <button
                        onClick={() =>
                          setSelected(selected === index ? null : index)
                        }
                        className="text-violet-400 flex items-center gap-1"
                      >
                        {selected === index ? "Hide" : "Investigate"}
                        {selected === index ? (
                          <ChevronUp size={15} />
                        ) : (
                          <ChevronDown size={15} />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selected !== null && filtered[selected] && (
          <div className="mt-5 p-5 rounded-xl border border-violet-500/30 bg-violet-500/5">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={18} className="text-orange-400" />
              <h3 className="font-semibold">Incident Investigation</h3>
            </div>

            <p className="text-sm text-slate-400 mb-1">Service</p>
            <p className="mb-3">
              {filtered[selected].service || "Unknown"}
            </p>

            <p className="text-sm text-slate-400 mb-1">Error message</p>
            <p className="mb-3">
              {filtered[selected].error_message ||
                filtered[selected].message ||
                "Not available"}
            </p>

            <p className="text-sm text-slate-400 mb-1">Probable root cause</p>
            <p className="mb-3">
              {filtered[selected].probable_root_cause ||
                filtered[selected].root_cause ||
                "Root-cause explanation is not included in the stored incident record. Review the error and related application logs."}
            </p>

            <p className="text-sm text-slate-400 mb-1">
              First seen / Last seen
            </p>
            <p>
              {filtered[selected].first_seen || "N/A"} /{" "}
              {filtered[selected].last_seen || "N/A"}
            </p>

            <p className="text-sm text-slate-400 mt-3 mb-1">
              Line numbers
            </p>
            <p>
              {Array.isArray(filtered[selected].line_numbers)
                ? filtered[selected].line_numbers.join(", ")
                : "Not available"}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
