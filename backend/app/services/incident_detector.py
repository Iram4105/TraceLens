import re
from collections import defaultdict
from datetime import datetime, timezone


def normalize_error_message(message):
    """Normalize volatile IDs, UUIDs, numbers and quoted values for grouping."""
    value = str(message or "").strip().lower()
    value = re.sub(r"\\b[0-9a-f]{8}-[0-9a-f-]{27,}\\b", "<uuid>", value)
    value = re.sub(r"\\b0x[0-9a-f]+\\b", "<id>", value)
    value = re.sub(r"\\b[0-9a-f]{12,}\\b", "<id>", value)
    value = re.sub(r"(['\"]).*?\\1", "<value>", value)
    value = re.sub(r"\\b\\d+(?:\\.\\d+)?\\b", "<n>", value)
    value = re.sub(r"\\s+", " ", value)
    return value


def detect_incidents(logs):
    """
    Group errors by service and normalized signature.
    Keep original messages and source line numbers for auditability.
    """
    incident_groups = defaultdict(list)
    for log in logs:
        if str(log.get("level", "")).upper() not in {"ERROR", "CRITICAL", "FATAL"}:
            continue
        service = log.get("service") or "unknown"
        signature = normalize_error_message(log.get("message", ""))
        if not signature:
            continue
        incident_groups[(service, signature)].append(log)

    detected_at = datetime.now(timezone.utc).isoformat()
    incidents = []
    for (service, signature), occurrences in incident_groups.items():
        occurrences.sort(key=lambda item: item.get("timestamp") or "")
        timestamps = [item.get("timestamp") for item in occurrences if item.get("timestamp")]
        original_messages = [item.get("message", "") for item in occurrences]
        representative = max(set(original_messages), key=original_messages.count) if original_messages else signature
        count = len(occurrences)
        incidents.append({
            "service": service,
            "error_message": representative,
            "normalized_signature": signature,
            "message_variants": sorted(set(original_messages)),
            "occurrence_count": count,
            "first_seen": timestamps[0] if timestamps else None,
            "last_seen": timestamps[-1] if timestamps else None,
            "detected_at": detected_at,
            "status": "OPEN",
            "severity": "CRITICAL" if count >= 3 else "HIGH",
            "line_numbers": [log.get("line_number") for log in occurrences],
        })

    incidents.sort(key=lambda item: item["occurrence_count"], reverse=True)
    return {"total_incidents": len(incidents), "incidents": incidents}
