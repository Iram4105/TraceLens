import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Upload, Search, FileText, AlertCircle, Info, AlertTriangle, X,
  RefreshCw, Loader2, BrainCircuit, Activity, ChevronDown, ChevronUp,
  ExternalLink, Clock3, Filter
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "/backend";
const AWS_API_URL = import.meta.env.VITE_AWS_API_URL ||
  "https://p2ye9xicge.execute-api.ap-southeast-2.amazonaws.com";

const severityStyle = {
  ERROR: "bg-red-500/10 text-red-400",
  WARN: "bg-orange-500/10 text-orange-400",
  INFO: "bg-blue-500/10 text-blue-400",
  DEBUG: "bg-slate-500/10 text-slate-400",
  TRACE: "bg-slate-500/10 text-slate-400"
};

const evidenceStyle = {
  SUPPORTING: "border-red-500/20 bg-red-500/5 text-red-300",
  CONTRADICTING: "border-amber-500/20 bg-amber-500/5 text-amber-300",
  CONTEXTUAL: "border-sky-500/20 bg-sky-500/5 text-sky-300"
};

function LogExplorer({ onAnalysis }) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [logs, setLogs] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [rootCauses, setRootCauses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("ALL");
  const [serviceFilter, setServiceFilter] = useState("ALL");
  const [incidentFilter, setIncidentFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [fileName, setFileName] = useState("");
  const [sourceFile, setSourceFile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = "Log Explorer";
    return () => { document.title = "TraceLens"; };
  }, []);

  const handleFileUpload = async (file) => {
    if (!file || loading) return;
    setError("");
    const name = file.name.trim().toLowerCase();
    if (!name.endsWith(".log") && !name.endsWith(".txt")) {
      setError("Choose a file ending in .log or .txt.");
      return;
    }
    if (file.size === 0) {
      setError("The uploaded file is empty.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    try {
      setLoading(true);
      const uploadResponse = await axios.post(
        `${API_URL}/api/logs/analyze`, formData, { timeout: 120000 }
      );
      const localData = uploadResponse.data;
      const objectKey = localData.storage?.object_key;
      if (!objectKey) throw new Error("AWS S3 object key was not returned by FastAPI.");

      const awsResponse = await axios.post(
        `${AWS_API_URL}/analyze`,
        { object_key: objectKey },
        { headers: { "Content-Type": "application/json" }, timeout: 120000 }
      );
      const awsData = awsResponse.data;
      if (!Array.isArray(awsData.logs) || !Array.isArray(awsData.incidents)) {
        throw new Error("Invalid response received from AWS.");
      }

      const formattedLogs = (localData.logs || awsData.logs).map((log, index) => ({
        id: log.line_number ?? index + 1,
        lineNumber: log.line_number ?? index + 1,
        timestamp: log.timestamp || "Unknown",
        service: log.service || "Unknown",
        severity: log.level || "INFO",
        message: log.message || "",
        rawLine: log.raw_line || log.message || "",
        stackTrace: log.stack_trace || []
      }));

      // Lambda remains the persisted incident source. Enrich its incidents with
      // the evidence computed by FastAPI for this exact uploaded object.
      const enrichedIncidents = awsData.incidents.map((incident) => {
        const localIncident = (localData.incidents || []).find((candidate) =>
          candidate.service === incident.service &&
          candidate.error_message === (incident.error_message || incident.message)
        );
        return {
          ...incident,
          evidence: localIncident?.evidence || [],
          source_file: localData.storage || null
        };
      });

      setLogs(formattedLogs);
      setIncidents(enrichedIncidents);
      setRootCauses(localData.root_cause_analysis || awsData.root_cause_analysis || []);
      setSummary(awsData.summary || localData.summary || null);
      setSourceFile(localData.storage || null);
      setFileName(file.name);
      setSearch("");
      setLevel("ALL");
      setServiceFilter("ALL");
    setIncidentFilter("ALL");
      setDateFrom("");
      setDateTo("");
      setSelectedIncident(null);
      onAnalysis?.({ ...awsData, incidents: enrichedIncidents });
    } catch (err) {
      console.error("TraceLens upload error:", err);
      if (err.response) {
        setError(err.response.data?.detail || err.response.data?.message ||
          `Server error (${err.response.status}). Please try again.`);
      } else if (err.code === "ECONNABORTED") {
        setError("The request timed out. Please try again.");
      } else {
        setError(err.message || "Unable to connect to TraceLens.");
      }
    } finally {
      setLoading(false);
    }
  };

  const services = useMemo(
    () => [...new Set(logs.map((log) => log.service).filter(Boolean))].sort(),
    [logs]
  );

  const filteredLogs = useMemo(() => logs.filter((log) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term ||
      log.message.toLowerCase().includes(term) ||
      log.service.toLowerCase().includes(term) ||
      log.rawLine.toLowerCase().includes(term);
    const matchesLevel = level === "ALL" || log.severity === level;
    const matchesService = serviceFilter === "ALL" || log.service === serviceFilter;
    const selectedForFilter = incidents.find((item) => String(item.incident_id || item.normalized_signature || `${item.service}:${item.error_message}`) === incidentFilter);
    const incidentLines = selectedForFilter ? new Set([...(selectedForFilter.line_numbers || []), ...(selectedForFilter.evidence || []).map((entry) => entry.line_number)]) : null;
    const matchesIncident = !incidentLines || incidentLines.has(log.lineNumber);
    const timestamp = new Date(log.timestamp);
    const matchesFrom = !dateFrom || (Number.isFinite(timestamp.getTime()) &&
      timestamp >= new Date(`${dateFrom}T00:00:00`));
    const matchesTo = !dateTo || (Number.isFinite(timestamp.getTime()) &&
      timestamp <= new Date(`${dateTo}T23:59:59`));
    return matchesSearch && matchesLevel && matchesService && matchesIncident && matchesFrom && matchesTo;
  }), [logs, incidents, search, level, serviceFilter, incidentFilter, dateFrom, dateTo]);

  const counts = {
    ALL: logs.length,
    ERROR: logs.filter((log) => log.severity === "ERROR").length,
    WARN: logs.filter((log) => log.severity === "WARN").length,
    INFO: logs.filter((log) => log.severity === "INFO").length
  };

  const resetLogs = () => {
    setLogs([]);
    setIncidents([]);
    setRootCauses([]);
    setSummary(null);
    setFileName("");
    setSourceFile(null);
    setSearch("");
    setLevel("ALL");
    setServiceFilter("ALL");
    setDateFrom("");
    setDateTo("");
    setSelectedIncident(null);
    setError("");
  };

  const jumpToEvidence = (incident) => {
    setSelectedIncident(incident);
    const firstLine = incident.evidence?.[0]?.line_number ??
      incident.line_numbers?.[0];
    if (firstLine) {
      document.getElementById(`log-line-${firstLine}`)?.scrollIntoView({
        behavior: "smooth", block: "center"
      });
    }
  };

  const selectedEvidence = selectedIncident?.evidence || [];

  return (
    <div className="min-h-screen bg-[#09090f] text-slate-100 p-5 md:p-9">
      <div className="flex flex-wrap justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold">Evidence Explorer</h1>
          <p className="text-slate-400 text-sm mt-2">
            Trace every incident to its original log lines and surrounding events.
          </p>
        </div>
        <button type="button" onClick={() => fileInputRef.current?.click()}
          disabled={loading}
          className="flex items-center gap-2 px-5 py-3 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 rounded-xl text-sm font-medium">
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
          {loading ? "Analyzing..." : "Upload Logs"}
        </button>
        <input ref={fileInputRef} type="file" accept=".log,.txt" className="hidden"
          disabled={loading}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            handleFileUpload(file);
          }} />
      </div>

      {error && (
        <div className="mb-5 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss error"><X size={18} /></button>
        </div>
      )}

      {fileName && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 bg-[#11111c] border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <FileText className="text-violet-400" />
            <div>
              <p className="text-sm font-medium">{fileName}</p>
              <p className="text-xs text-slate-500">{logs.length} parsed entries · Original file stored in AWS S3</p>
            </div>
          </div>
          <button onClick={resetLogs} className="text-slate-400 hover:text-red-400" title="Clear current analysis">
            <RefreshCw size={18} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        {[
          { label: "Total Logs", value: counts.ALL, icon: FileText },
          { label: "Errors", value: counts.ERROR, icon: AlertCircle },
          { label: "Warnings", value: counts.WARN, icon: AlertTriangle },
          { label: "Info", value: counts.INFO, icon: Info }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="bg-[#11111c] border border-white/10 rounded-xl p-5">
              <div className="flex justify-between">
                <p className="text-sm text-slate-400">{item.label}</p>
                <Icon size={19} className="text-violet-400" />
              </div>
              <h2 className="text-3xl font-bold mt-4">{item.value}</h2>
            </div>
          );
        })}
      </div>

      {summary && (
        <div className="bg-[#11111c] border border-violet-500/20 rounded-xl p-5 mb-7">
          <div className="flex items-center gap-2 mb-5">
            <Activity className="text-violet-400" size={20} />
            <h2 className="font-semibold">Analysis Summary</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Lines", value: summary.total_lines },
              { label: "Parsed Logs", value: summary.parsed_logs },
              { label: "Invalid Logs", value: summary.invalid_logs },
              { label: "Detected Incidents", value: incidents.length }
            ].map((item) => (
              <div key={item.label}>
                <p className="text-xs text-slate-500">{item.label}</p>
                <p className="text-2xl font-bold mt-2">{item.value ?? 0}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {incidents.length > 0 && (
        <section className="bg-[#11111c] border border-white/10 rounded-xl p-5 mb-7">
          <div className="flex items-center gap-2 mb-5">
            <AlertTriangle className="text-violet-400" size={20} />
            <h2 className="font-semibold">Incident Evidence</h2>
            <span className="ml-auto text-xs text-slate-500">{incidents.length} incidents</span>
          </div>
          <div className="space-y-3">
            {incidents.map((incident, index) => {
              const isSelected = selectedIncident === incident;
              return (
                <div key={incident.incident_id || `${incident.service}-${incident.error_message}-${index}`}
                  className={`rounded-xl border p-4 ${isSelected ? "border-violet-500/50 bg-violet-500/5" : "border-white/10"}`}>
                  <div className="flex flex-wrap justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-sm break-words">{incident.error_message || incident.message}</p>
                      <p className="text-xs text-slate-500 mt-2">Service: {incident.service || "Unknown"} · {incident.occurrence_count ?? 1} occurrence(s)</p>
                    </div>
                    <span className={`h-fit px-3 py-1 rounded-full text-xs ${incident.severity === "CRITICAL" ? "bg-red-500/10 text-red-400" : "bg-orange-500/10 text-orange-400"}`}>
                      {incident.severity || "UNKNOWN"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-slate-400">
                    <span>First: {incident.first_seen || "Unknown"}</span>
                    <span>Last: {incident.last_seen || "Unknown"}</span>
                    <span>{incident.evidence?.length || 0} evidence entries</span>
                    <button onClick={() => isSelected ? setSelectedIncident(null) : jumpToEvidence(incident)}
                      className="ml-auto inline-flex items-center gap-1 text-violet-300 hover:text-violet-200">
                      {isSelected ? "Hide evidence" : "Investigate evidence"}
                      {isSelected ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  </div>
                  {isSelected && (
                    <div className="mt-4 border-t border-white/10 pt-4">
                      <div className="flex flex-wrap gap-3 mb-3 text-xs">
                        {["SUPPORTING", "CONTRADICTING", "CONTEXTUAL"].map((kind) => (
                          <span key={kind} className={`px-2 py-1 rounded border ${evidenceStyle[kind]}`}>
                            {kind}: {selectedEvidence.filter((entry) => entry.classification === kind).length}
                          </span>
                        ))}
                      </div>
                      {selectedEvidence.length === 0 ? (
                        <p className="text-sm text-amber-300">No linked evidence was returned for this incident. Re-upload the log after the backend update is deployed.</p>
                      ) : (
                        <div className="space-y-2">
                          {selectedEvidence.map((entry) => (
                            <button key={entry.line_number} type="button"
                              onClick={() => document.getElementById(`log-line-${entry.line_number}`)?.scrollIntoView({ behavior: "smooth", block: "center" })}
                              className={`w-full text-left rounded-lg border p-3 ${evidenceStyle[entry.classification] || "border-white/10 bg-white/5"}`}>
                              <div className="flex flex-wrap justify-between gap-2 text-xs mb-2">
                                <span>Line {entry.line_number} · {entry.timestamp || "Time unavailable"} · {entry.service}</span>
                                <span>{entry.classification}</span>
                              </div>
                              <p className="text-sm font-mono break-all">{entry.raw_line || entry.message}</p>
                              <p className="text-xs opacity-80 mt-2">{entry.explanation}</p>
                            </button>
                          ))}
                        </div>
                      )}
                      {incident.source_file?.object_key && (
                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                          <span className="text-slate-500 break-all">AWS S3 source: {incident.source_file.object_key}</span>
                          <button type="button" onClick={async () => {
                            try {
                              const response = await axios.get(`${API_URL}/api/logs/download`, {
                                params: { object_key: incident.source_file.object_key }
                              });
                              if (!response.data?.download_url) throw new Error("Download URL was not returned.");
                              window.open(response.data.download_url, "_blank", "noopener,noreferrer");
                            } catch (downloadError) {
                              setError(downloadError.response?.data?.detail || downloadError.message || "Unable to retrieve original S3 log.");
                            }
                          }} className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200">
                            <ExternalLink size={13} /> Open original log
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {summary && (
        <section className="bg-[#11111c] border border-violet-500/20 rounded-xl p-5 mb-7">
          <div className="flex items-center gap-2 mb-5">
            <BrainCircuit className="text-violet-400" size={22} />
            <h2 className="font-semibold">Root Cause Investigation</h2>
            <span className="ml-auto text-xs text-slate-500">{rootCauses.length} probable causes</span>
          </div>
          {rootCauses.length === 0 ? (
            <p className="text-sm text-slate-400">No probable root causes identified.</p>
          ) : (
            <div className="space-y-4">
              {rootCauses.map((item, index) => (
                <div key={`${item.service}-${item.error}-${index}`} className="border border-white/10 rounded-xl p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-violet-300">{item.probable_root_cause}</h3>
                      <p className="text-xs text-violet-400 mt-2">Category: {item.category || "Application Failure"}</p>
                    </div>
                    <span className="h-fit text-xs px-3 py-1 rounded-full bg-orange-500/10 text-orange-400">{item.confidence} CONFIDENCE</span>
                  </div>
                  <p className="text-sm text-slate-300 mt-3">Service: {item.service}</p>
                  <p className="text-sm text-slate-400 mt-2">Error: {item.error}</p>
                  <div className="mt-4">
                    <p className="text-sm font-medium">Evidence</p>
                    <ul className="list-disc pl-5 mt-2 text-sm text-slate-400">
                      {(item.evidence || []).map((point, evidenceIndex) => <li key={evidenceIndex}>{point}</li>)}
                    </ul>
                  </div>
                  <div className="mt-4 bg-violet-500/5 border border-violet-500/10 rounded-lg p-3">
                    <p className="text-sm font-medium text-violet-300">Recommended Action</p>
                    <p className="text-sm text-slate-300 mt-2 whitespace-pre-line">{item.recommendation}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="bg-[#11111c] border border-white/10 rounded-xl p-5 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter size={17} className="text-violet-400" />
          <h2 className="font-semibold">Search & Filters</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          <div className="flex items-center gap-3 bg-[#09090f] border border-white/10 rounded-lg px-4">
            <Search size={18} className="text-slate-500" />
            <input value={search} onChange={(event) => setSearch(event.target.value)}
              placeholder="Search message, service or raw line..."
              className="bg-transparent outline-none py-3 w-full text-sm" />
          </div>
          <select value={level} onChange={(event) => setLevel(event.target.value)}
            className="bg-[#09090f] border border-white/10 rounded-lg px-4 py-3 text-sm">
            <option value="ALL">All levels</option>
            {["ERROR", "WARN", "INFO", "DEBUG", "TRACE"].map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          <select value={serviceFilter} onChange={(event) => setServiceFilter(event.target.value)}
            className="bg-[#09090f] border border-white/10 rounded-lg px-4 py-3 text-sm">
            <option value="ALL">All services</option>
            {services.map((service) => <option key={service} value={service}>{service}</option>)}
          </select>
          <select value={incidentFilter} onChange={(event) => setIncidentFilter(event.target.value)} className="bg-[#09090f] border border-white/10 rounded-lg px-4 py-3 text-sm">
            <option value="ALL">All incidents</option>
            {incidents.map((item, index) => {
              const id = String(item.incident_id || item.normalized_signature || `${item.service}:${item.error_message}:${index}`);
              return <option key={id} value={id}>{item.service}: {(item.error_message || item.message || "Incident").slice(0, 55)}</option>;
            })}
          </select>
          <label className="text-xs text-slate-500">From
            <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)}
              className="block w-full mt-1 bg-[#09090f] border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200" />
          </label>
          <label className="text-xs text-slate-500">To
            <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)}
              className="block w-full mt-1 bg-[#09090f] border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200" />
          </label>
        </div>
      </section>

      <section className="bg-[#11111c] border border-white/10 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-white/10 flex flex-wrap justify-between gap-2">
          <div>
            <h2 className="font-semibold">Original Log Evidence</h2>
            <p className="text-xs text-slate-500 mt-1">Showing {filteredLogs.length} of {logs.length} entries · source line numbers preserved</p>
          </div>
          {sourceFile?.object_key && <span className="text-xs text-emerald-300">Stored in S3</span>}
        </div>
        {filteredLogs.length === 0 ? (
          <div role={logs.length === 0 ? "button" : undefined}
            tabIndex={logs.length === 0 && !loading ? 0 : undefined}
            aria-label={logs.length === 0 ? "Upload a log file" : "No matching logs found"}
            onClick={() => { if (logs.length === 0 && !loading) fileInputRef.current?.click(); }}
            onKeyDown={(event) => {
              if (logs.length === 0 && !loading && (event.key === "Enter" || event.key === " ")) {
                event.preventDefault(); fileInputRef.current?.click();
              }
            }}
            onDragOver={(event) => { if (logs.length === 0 && !loading) { event.preventDefault(); setIsDragging(true); } }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault(); setIsDragging(false);
              if (!loading && logs.length === 0) handleFileUpload(event.dataTransfer.files?.[0]);
            }}
            className={`py-16 px-5 text-center ${logs.length === 0 ? "cursor-pointer hover:bg-violet-500/5" : ""} ${isDragging ? "bg-violet-500/10 border-2 border-dashed border-violet-400" : ""}`}>
            <FileText size={38} className="mx-auto text-slate-600 mb-4" />
            <p className="font-medium">{logs.length === 0 ? "No logs uploaded yet" : "No matching logs found"}</p>
            <p className="text-sm text-slate-500 mt-2">{logs.length === 0 ? "Upload a .log or .txt file to begin." : "Change your search or filters."}</p>
            {logs.length === 0 && <p className="text-sm text-violet-400 mt-4">Click here or drag and drop your log file</p>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-500 border-b border-white/10 bg-white/2">
                <tr>
                  <th className="p-4">Source line</th><th className="p-4">Timestamp</th>
                  <th className="p-4">Level</th><th className="p-4">Service</th><th className="p-4">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredLogs.map((log) => {
                  const linked = selectedEvidence.some((entry) => entry.line_number === log.lineNumber);
                  return (
                    <tr id={`log-line-${log.lineNumber}`} key={log.id}
                      className={`hover:bg-white/5 ${linked ? "bg-violet-500/10 ring-1 ring-inset ring-violet-500/30" : ""}`}>
                      <td className="p-4 text-slate-500 font-mono">{log.lineNumber}</td>
                      <td className="p-4 whitespace-nowrap text-slate-400">{log.timestamp}</td>
                      <td className="p-4"><span className={`px-3 py-1 rounded-full text-xs ${severityStyle[log.severity] || "bg-gray-500/10 text-gray-400"}`}>{log.severity}</span></td>
                      <td className="p-4 text-slate-300">{log.service}</td>
                      <td className="p-4 text-slate-300 min-w-64 font-mono">{search.trim() && log.message.toLowerCase().includes(search.trim().toLowerCase()) ? <>{log.message.split(new RegExp(`(${search.trim().replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\                      <td className="p-4 text-slate-300 min-w-64 font-mono">
                        {search.trim() && log.message.toLowerCase().includes(search.trim().toLowerCase())
                          ? log.message.split(search.trim()).map((part, index) => <span key={index}>{index > 0 && <mark className="bg-yellow-300/30 text-yellow-100 rounded px-0.5">{search.trim()}</mark>}{part}</span>)
                          : log.message}
                        {log.stackTrace.length > 0 && (
                          <details className="mt-2 text-xs text-slate-400">
                            <summary className="cursor-pointer text-violet-300">View {log.stackTrace.length} stack-trace line(s)</summary>
                            <pre className="mt-2 whitespace-pre-wrap break-all">{log.stackTrace.map((entry) => "#" + entry.line_number + " " + entry.raw_line).join("\n")}</pre>
                          </details>
                        )}
                      </td>")})`, "ig")).map((part, index) => part.toLowerCase() === search.trim().toLowerCase() ? <mark key={index} className="bg-yellow-300/30 text-yellow-100 rounded px-0.5">{part}</mark> : part)}</> : log.message}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default LogExplorer;
