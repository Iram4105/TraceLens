
import { useEffect, useMemo, useState } from "react";
import { Cloud, RefreshCw, Activity } from "lucide-react";

const API = import.meta.env.VITE_AWS_API_URL || "https://p2ye9xicge.execute-api.ap-southeast-2.amazonaws.com";

export default function Services() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch incidents when the page first loads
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
        if (active) {
          setError(err.message || "Unable to load services.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Refresh data when the user clicks Refresh
  const loadServices = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/incidents`);

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      setIncidents(data.incidents || []);
    } catch (err) {
      setError(err.message || "Unable to load services.");
    } finally {
      setLoading(false);
    }
  };

  // Group incidents by service
  // Group incidents by normalized service name
const services = useMemo(() => {
  const grouped = {};

  incidents.forEach((item) => {
    const originalName = (item.service || "Unknown").trim();

    // Ignore capitalization, spaces, hyphens and underscores
    const key = originalName.toLowerCase().replace(/[\s_-]/g, "");

    if (!grouped[key]) {
      grouped[key] = {
        name: originalName,
        incidents: 0,
        critical: 0,
        high: 0,
      };
    }

    // Prefer the properly capitalized service name for display
    if (
      /[A-Z]/.test(originalName) &&
      !/[A-Z]/.test(grouped[key].name)
    ) {
      grouped[key].name = originalName;
    }

    grouped[key].incidents += 1;

    if (item.severity === "CRITICAL") {
      grouped[key].critical += 1;
    }

    if (item.severity === "HIGH") {
      grouped[key].high += 1;
    }
  });

  return Object.values(grouped);
}, [incidents]);
  return (
   <main className="flex-1 w-full min-w-0 min-h-screen bg-[#09090f] text-slate-100 p-5 md:p-9">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold">Services</h1>
          <p className="text-slate-400 text-sm mt-1">
            Application services observed in stored incidents.
          </p>
        </div>

        <button
          onClick={loadServices}
          disabled={loading}
          className="flex gap-2 items-center bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-2 rounded-xl"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="text-slate-400">Loading services from AWS...</p>
      ) : error ? (
        <p className="text-red-400">{error}</p>
      ) : services.length === 0 ? (
        <p className="text-slate-400">
          No services found yet. Upload logs first.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {services.map((service) => (
            <div
              key={service.name}
              className="bg-[#11111c] border border-white/10 rounded-2xl p-6"
            >
              <div className="flex justify-between items-center mb-5">
                <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400">
                  <Cloud size={24} />
                </div>

                <span className="text-xs text-emerald-400">Observed</span>
              </div>

              <h2 className="text-lg font-semibold">{service.name}</h2>

              <p className="text-sm text-slate-500 mt-1">
                Detected in stored logs
              </p>

              <div className="grid grid-cols-3 gap-2 mt-6">
                <div>
                  <p className="text-xs text-slate-500">Incidents</p>
                  <p className="text-xl font-bold">{service.incidents}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Critical</p>
                  <p className="text-xl font-bold text-red-400">
                    {service.critical}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">High</p>
                  <p className="text-xl font-bold text-orange-400">
                    {service.high}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 mt-5">
                <Activity size={14} />
                Based on DynamoDB incident records
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
