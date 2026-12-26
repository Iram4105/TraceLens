
import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";

import {
  Upload,
  Search,
  FileText,
  AlertCircle,
  Info,
  AlertTriangle,
  X,
  RefreshCw,
  Loader2,
  BrainCircuit,
  Activity
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "/backend";
const AWS_API_URL =
  import.meta.env.VITE_AWS_API_URL || "https://p2ye9xicge.execute-api.ap-southeast-2.amazonaws.com";

function LogExplorer({ onAnalysis }) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    document.title = "Log Explorer";
    return () => {
      document.title = "TraceLens";
    };
  }, []);
  const [logs, setLogs] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [rootCauses, setRootCauses] = useState([]);
  const [summary, setSummary] = useState(null);

  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("ALL");

  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Upload file, analyze it with FastAPI, then invoke AWS Lambda
  const handleFileUpload = async (file) => {
    if (!file || loading) return;

    setError("");

    // Validate the actual selected filename (case-insensitive).
    const selectedFileName = file.name.trim().toLowerCase();
    const isSupportedFile =
      selectedFileName.endsWith(".log") ||
      selectedFileName.endsWith(".txt");

    if (!isSupportedFile) {
      setError(
        `Selected file "${file.name}" is not supported. Choose a file ending exactly in .log or .txt.`
      );
      return;
    }

    // Reject empty files before uploading.
    if (file.size === 0) {
      setError("The uploaded file is empty. Please select a valid log file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setLoading(true);

      // STEP 1: FastAPI validates and analyzes the file, then stores it in S3.
      const uploadResponse = await axios.post(
        `${API_URL}/api/logs/analyze`,
        formData,
        { timeout: 120000 }
      );

      const localData = uploadResponse.data;
      const objectKey = localData.storage?.object_key;

      if (!objectKey) {
        throw new Error("AWS S3 object key was not returned by FastAPI.");
      }

      // STEP 2: Ask AWS Lambda to process the same S3 object.
      const awsResponse = await axios.post(
        `${AWS_API_URL}/analyze`,
        { object_key: objectKey },
        {
          headers: {
            "Content-Type": "application/json",
          },
          timeout: 120000,
        }
      );

      const data = awsResponse.data;

      // Validate the response before updating the UI.
      if (!Array.isArray(data.logs) || !Array.isArray(data.incidents)) {
        throw new Error("Invalid response received from AWS. Please try again.");
      }

      // STEP 3: Format AWS logs for the existing Log Explorer table.
      const formattedLogs = data.logs.map((log, index) => ({
        id: log.line_number ?? index + 1,
        timestamp: log.timestamp || "Unknown",
        service: log.service || "Unknown",
        severity: log.level || "INFO",
        message: log.message || "",
      }));

      // STEP 4: Keep AWS as the source for logs and persisted incidents.
      // Use FastAPI's richer root-cause analysis, with Lambda as fallback.
      setLogs(formattedLogs);
      setIncidents(data.incidents);
      setRootCauses(
        localData.root_cause_analysis ||
        data.root_cause_analysis ||
        []
      );
      setSummary(data.summary || localData.summary || null);
      onAnalysis?.(data);

      setFileName(file.name);
      setSearch("");
      setLevel("ALL");
    } catch (err) {
      console.error("TraceLens upload error:", err);

      if (err.response) {
        setError(
          err.response.data?.detail ||
          err.response.data?.message ||
          `Server error (${err.response.status}). Please try again.`
        );
      } else if (err.code === "ECONNABORTED") {
        setError("The request timed out. Please try again.");
      } else {
        setError(
          err.message ||
          "Unable to connect to TraceLens. Check that FastAPI is running."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // Filter logs
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesLevel =
        level === "ALL" || log.severity === level;

      const matchesSearch =
        log.message.toLowerCase().includes(search.toLowerCase()) ||
        log.service.toLowerCase().includes(search.toLowerCase());

      return matchesLevel && matchesSearch;
    });
  }, [logs, level, search]);

  // Calculate severity counts
  const counts = {
    ALL: logs.length,
    ERROR: logs.filter((log) => log.severity === "ERROR").length,
    WARN: logs.filter((log) => log.severity === "WARN").length,
    INFO: logs.filter((log) => log.severity === "INFO").length
  };

  const severityStyle = {
    ERROR: "bg-red-500/10 text-red-400",
    WARN: "bg-orange-500/10 text-orange-400",
    INFO: "bg-blue-500/10 text-blue-400",
    DEBUG: "bg-slate-500/10 text-slate-400",
    TRACE: "bg-slate-500/10 text-slate-400"
  };

  // Clear all analysis data
  const resetLogs = () => {
    setLogs([]);
    setIncidents([]);
    setRootCauses([]);
    setSummary(null);
    setFileName("");
    setSearch("");
    setLevel("ALL");
    setError("");
  };

  return (
    <div className="min-h-screen bg-[#09090f] text-slate-100 p-5 md:p-9">

      {/* Header */}
      <div className="flex flex-wrap justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold">
            Log Explorer
          </h1>

          <p className="text-slate-400 text-sm mt-2">
            Upload, search and investigate application logs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={loading}
          className="flex items-center gap-2 px-5 py-3 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 rounded-xl text-sm font-medium"
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Upload size={18} />
          )}
          {loading ? "Analyzing..." : "Upload Logs"}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".log,.txt"
          className="hidden"
          disabled={loading}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            handleFileUpload(file);
          }}
        />
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-5 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex justify-between">
          <span>{error}</span>

          <button onClick={() => setError("")}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* File Information */}
      {fileName && (
        <div className="mb-6 flex items-center justify-between bg-[#11111c] border border-white/10 rounded-xl p-4">

          <div className="flex items-center gap-3">
            <FileText className="text-violet-400" />

            <div>
              <p className="text-sm font-medium">
                {fileName}
              </p>

              <p className="text-xs text-slate-500">
                {logs.length} log entries processed by backend
              </p>
            </div>
          </div>

          <button
            onClick={resetLogs}
            className="text-slate-400 hover:text-red-400"
            title="Clear logs"
          >
            <RefreshCw size={18} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">

        {[
          { label: "Total Logs", value: counts.ALL, icon: FileText },
          { label: "Errors", value: counts.ERROR, icon: AlertCircle },
          { label: "Warnings", value: counts.WARN, icon: AlertTriangle },
          { label: "Info", value: counts.INFO, icon: Info }
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="bg-[#11111c] border border-white/10 rounded-xl p-5"
            >
              <div className="flex justify-between">
                <p className="text-sm text-slate-400">
                  {item.label}
                </p>

                <Icon size={19} className="text-violet-400" />
              </div>

              <h2 className="text-3xl font-bold mt-4">
                {item.value}
              </h2>
            </div>
          );
        })}
      </div>

      {/* Backend Analysis Summary */}
      {summary && (
        <div className="bg-[#11111c] border border-violet-500/20 rounded-xl p-5 mb-7">

          <div className="flex items-center gap-2 mb-5">
            <Activity className="text-violet-400" size={20} />

            <h2 className="font-semibold">
              Backend Analysis Summary
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

            {[
              { label: "Total Lines", value: summary.total_lines },
              { label: "Parsed Logs", value: summary.parsed_logs },
              { label: "Invalid Logs", value: summary.invalid_logs },
              { label: "Total Incidents", value: summary.total_incidents }
            ].map((item) => (
              <div key={item.label}>
                <p className="text-xs text-slate-500">
                  {item.label}
                </p>

                <p className="text-2xl font-bold mt-2">
                  {item.value}
                </p>
              </div>
            ))}

          </div>
        </div>
      )}

      {/* Incident Detection */}
      {summary && (
        <div className="bg-[#11111c] border border-white/10 rounded-xl p-5 mb-7">

          <div className="flex items-center gap-2 mb-5">
            <BrainCircuit className="text-violet-400" size={21} />

            <h2 className="font-semibold">
              Detected Incidents
            </h2>

            <span className="ml-auto text-xs text-slate-500">
              {incidents.length} incidents found
            </span>
          </div>

          {incidents.length === 0 ? (
            <p className="text-sm text-slate-500">
              No ERROR-level incidents detected.
            </p>
          ) : (
            <div className="space-y-3">
              {incidents.map((incident, index) => (
                <div
                  key={`${incident.service}-${incident.error_message}-${index}`}
                  className="border border-white/10 rounded-xl p-4"
                >
                  <div className="flex flex-wrap justify-between gap-3">

                    <div>
                      <p className="font-medium text-sm">
                        {incident.error_message}
                      </p>

                      <p className="text-xs text-slate-500 mt-2">
                        Service: {incident.service}
                      </p>
                    </div>

                    <span className={`h-fit px-3 py-1 rounded-full text-xs ${
                      incident.severity === "CRITICAL"
                        ? "bg-red-500/10 text-red-400"
                        : "bg-orange-500/10 text-orange-400"
                    }`}>
                      {incident.severity}
                    </span>

                  </div>

                  <div className="flex flex-wrap gap-5 mt-4 text-xs text-slate-400">

                    <span>
                      Occurrences: {incident.occurrence_count}
                    </span>

                    <span>
                      First seen: {incident.first_seen}
                    </span>

                    <span>
                      Last seen: {incident.last_seen}
                    </span>

                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Root Cause Analysis */}
      {summary && (
        <div className="bg-[#11111c] border border-violet-500/20 rounded-xl p-5 mb-7">
          <div className="flex items-center gap-2 mb-5">
            <BrainCircuit className="text-violet-400" size={22} />
            <h2 className="font-semibold">Root Cause Investigation</h2>
            <span className="ml-auto text-xs text-slate-500">
              {rootCauses.length} probable causes
            </span>
          </div>

          {rootCauses.length === 0 ? (
            <p className="text-sm text-slate-400">
              No probable root causes identified.
            </p>
          ) : (
            <div className="space-y-4">
              {rootCauses.map((item, index) => (
                <div
                  key={`${item.service}-${item.error}-${index}`}
                  className="border border-white/10 rounded-xl p-4"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <h3 className="font-semibold text-violet-300">
                      {item.probable_root_cause}
                      <p className="text-xs text-violet-400 mt-2">
                         Category: {item.category || "Application Failure"}
                      </p>
                    </h3>
                    <span className="h-fit text-xs px-3 py-1 rounded-full bg-orange-500/10 text-orange-400">
                      {item.confidence} CONFIDENCE
                    </span>
                  </div>

                  <p className="text-sm text-slate-300 mt-3">
                    Service: {item.service}
                  </p>
                  <p className="text-sm text-slate-400 mt-2">
                    Error: {item.error}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">
                    Occurrences: {item.occurrences}
                  </p>

                  <div className="mt-4">
                    <p className="text-sm font-medium text-slate-200">
                      Evidence
                    </p>
                    <ul className="list-disc pl-5 mt-2 text-sm text-slate-400">
                      {(item.evidence || []).map((point, evidenceIndex) => (
                        <li key={evidenceIndex}>{point}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 bg-violet-500/5 border border-violet-500/10 rounded-lg p-3">
                    <p className="text-sm font-medium text-violet-300">
                      Recommended Action
                    </p>
                    <p className="text-sm text-slate-300 mt-2">
                      {item.recommendation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-[#11111c] border border-white/10 rounded-xl p-5 mb-6">

        <div className="flex flex-col md:flex-row gap-4">

          <div className="flex items-center gap-3 bg-[#09090f] border border-white/10 rounded-lg px-4 flex-1">
            <Search size={18} className="text-slate-500" />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search logs or services..."
              className="bg-transparent outline-none py-3 w-full text-sm"
            />
          </div>

          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="bg-[#09090f] border border-white/10 rounded-lg px-4 py-3 text-sm outline-none"
          >
            <option value="ALL">All Levels</option>
            <option value="ERROR">Errors</option>
            <option value="WARN">Warnings</option>
            <option value="INFO">Info</option>
            <option value="DEBUG">Debug</option>
            <option value="TRACE">Trace</option>
          </select>

        </div>
      </div>

      {/* Log Table */}
      <div className="bg-[#11111c] border border-white/10 rounded-xl overflow-hidden">

        <div className="p-5 border-b border-white/10 flex justify-between">
          <div>
            <h2 className="font-semibold">
              Log Entries
            </h2>

            <p className="text-xs text-slate-500 mt-1">
              Showing {filteredLogs.length} of {logs.length} entries
            </p>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div
            role={logs.length === 0 ? "button" : undefined}
            tabIndex={logs.length === 0 && !loading ? 0 : undefined}
            aria-label={logs.length === 0 ? "Upload a log file" : "No matching logs found"}
            onClick={() => {
              if (logs.length === 0 && !loading) fileInputRef.current?.click();
            }}
            onKeyDown={(event) => {
              if (
                logs.length === 0 &&
                !loading &&
                (event.key === "Enter" || event.key === " ")
              ) {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(event) => {
              if (logs.length === 0 && !loading) {
                event.preventDefault();
                setIsDragging(true);
              }
            }}
            onDragLeave={(event) => {
              event.preventDefault();
              setIsDragging(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              if (!loading && logs.length === 0) {
                handleFileUpload(event.dataTransfer.files?.[0]);
              }
            }}
            className={`py-16 px-5 text-center transition-colors ${
              logs.length === 0 && !loading
                ? "cursor-pointer hover:bg-violet-500/5 focus:outline-none focus:ring-2 focus:ring-violet-500"
                : ""
            } ${
              isDragging
                ? "bg-violet-500/10 border-2 border-dashed border-violet-400"
                : ""
            }`}
          >
            <FileText
              size={38}
              className="mx-auto text-slate-600 mb-4"
            />

            <p className="font-medium">
              {logs.length === 0
                ? "No logs uploaded yet"
                : "No matching logs found"}
            </p>

            <p className="text-sm text-slate-500 mt-2">
              {logs.length === 0
                ? "Upload a .log or .txt file to begin."
                : "Try changing your search or severity filter."}
            </p>

            {logs.length === 0 && (
              <p className="text-sm text-violet-400 mt-4">
                {isDragging
                  ? "Drop your file here"
                  : "Click here or drag and drop your log file"}
              </p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="text-slate-500 border-b border-white/10 bg-white/2">
                <tr>
                  <th className="p-4">#</th>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">Level</th>
                  <th className="p-4">Service</th>
                  <th className="p-4">Message</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">

                {filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-white/2"
                  >

                    <td className="p-4 text-slate-500">
                      {log.id}
                    </td>

                    <td className="p-4 whitespace-nowrap text-slate-400">
                      {log.timestamp}
                    </td>

                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs ${
                        severityStyle[log.severity] ||
                        "bg-gray-500/10 text-gray-400"
                      }`}>
                        {log.severity}
                      </span>
                    </td>

                    <td className="p-4 text-slate-300">
                      {log.service}
                    </td>

                    <td className="p-4 text-slate-300 min-w-64">
                      {log.message}
                    </td>

                  </tr>
                ))}

              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}

export default LogExplorer;
