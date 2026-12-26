"""Build evidence views for detected incidents from parsed source logs."""

RECOVERY_MARKERS = (
    "recovered", "recovery complete", "healthy", "health check passed",
    "connection restored", "successfully connected", "service started"
)


def build_incident_evidence(logs, incident, context_lines=2):
    """Return exact matching evidence and nearby context using source line numbers."""
    line_numbers = {
        int(value) for value in (incident.get("line_numbers") or [])
        if str(value).isdigit()
    }
    service = str(incident.get("service") or "").strip().lower()
    message = str(incident.get("error_message") or incident.get("message") or "").strip().lower()

    by_line = {
        int(log["line_number"]): log
        for log in logs
        if str(log.get("line_number", "")).isdigit()
    }

    selected = {}
    for line_number, log in by_line.items():
        same_service = str(log.get("service") or "").strip().lower() == service
        same_error = str(log.get("message") or "").strip().lower() == message
        if line_number in line_numbers or (same_service and same_error):
            selected[line_number] = ("SUPPORTING", "This line matches the incident's service and error message.")

    for source_line in list(selected):
        for line_number in range(max(1, source_line - context_lines), source_line + context_lines + 1):
            if line_number in by_line and line_number not in selected:
                log = by_line[line_number]
                same_service = str(log.get("service") or "").strip().lower() == service
                if same_service:
                    selected[line_number] = (
                        "CONTRADICTING" if any(
                            marker in str(log.get("message") or "").lower()
                            for marker in RECOVERY_MARKERS
                        ) else "CONTEXTUAL",
                        "This nearby event indicates a possible recovery signal." if any(
                            marker in str(log.get("message") or "").lower()
                            for marker in RECOVERY_MARKERS
                        ) else "This nearby event provides context around the incident."
                    )

    result = []
    for line_number in sorted(selected):
        log = by_line[line_number]
        role, reason = selected[line_number]
        result.append({
            "line_number": line_number,
            "timestamp": log.get("timestamp"),
            "severity": log.get("level"),
            "service": log.get("service"),
            "message": log.get("message"),
            "raw_line": log.get("raw_line") or log.get("message"),
            "classification": role,
            "explanation": reason
        })
    return result
