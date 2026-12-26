"""Build traceable, explainable evidence views for detected incidents."""

import re
from datetime import datetime

RECOVERY_PATTERNS = (
    r"\b(recovered|recovery complete|healthy|health check passed|connection restored|successfully connected|service started)\b",
    r"\b(resumed|back online|ready to accept requests|dependency available)\b",
)
FAILURE_PATTERNS = (
    r"\b(timeout|timed out|failed|failure|exception|unavailable|refused|refusal|"
    r"out of memory|oom|crash|traceback|deadlock|connection reset|retry exhausted)\b",
)


def _timestamp(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None


def _classify(log, incident, is_exact):
    message = str(log.get("message") or "")
    lower = message.lower()
    if is_exact:
        return "SUPPORTING", (
            "Exact incident match: this source line is recorded in the incident's "
            "line references and matches its service/error signature."
        )
    if any(re.search(pattern, lower, re.I) for pattern in RECOVERY_PATTERNS):
        return "CONTRADICTING", (
            "Possible recovery signal: the message indicates restored or healthy "
            "behavior. Confirm whether it occurred after the failure."
        )
    if any(re.search(pattern, lower, re.I) for pattern in FAILURE_PATTERNS):
        return "SUPPORTING", (
            "Related failure signal: this message contains an error/failure indicator "
            "near the incident and may describe a contributing event."
        )
    return "CONTEXTUAL", (
        "Context only: this event is close to the incident in the source log. "
        "It is not sufficient by itself to prove causation."
    )


def build_incident_evidence(logs, incident, context_lines=3):
    """Return exact source matches, stack traces and adjacent cross-service context."""
    line_numbers = {
        int(value) for value in (incident.get("line_numbers") or [])
        if str(value).isdigit()
    }
    service = str(incident.get("service") or "").strip().lower()
    message = str(incident.get("error_message") or incident.get("message") or "").strip().lower()
    by_line = {
        int(log["line_number"]): log for log in logs
        if str(log.get("line_number", "")).isdigit()
    }

    exact_lines = set(line_numbers)
    for number, log in by_line.items():
        same_service = str(log.get("service") or "").strip().lower() == service
        same_message = str(log.get("message") or "").strip().lower() == message
        if same_service and same_message:
            exact_lines.add(number)

    selected = {}
    for source_line in exact_lines:
        if source_line not in by_line:
            continue
        start = max(1, source_line - max(0, context_lines))
        end = source_line + max(0, context_lines)
        for number in range(start, end + 1):
            if number in by_line:
                selected[number] = number in exact_lines

    results = []
    for number in sorted(selected):
        log = by_line[number]
        is_exact = selected[number]
        classification, explanation = _classify(log, incident, is_exact)
        results.append({
            "line_number": number,
            "timestamp": log.get("timestamp"),
            "severity": log.get("level"),
            "service": log.get("service"),
            "message": log.get("message"),
            "raw_line": log.get("raw_line") or log.get("message"),
            "stack_trace": log.get("stack_trace") or [],
            "classification": classification,
            "explanation": explanation,
            "is_incident_match": is_exact,
        })
    return results
