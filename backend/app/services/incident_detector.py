from collections import defaultdict
from datetime import datetime, timezone


def detect_incidents(logs):
    """
    Group ERROR logs by service and error message.
    Record event timestamps separately from the detection timestamp.
    """

    incident_groups = defaultdict(list)

    for log in logs:
        if log.get("level") == "ERROR":
            key = (log.get("service", "unknown"), log.get("message", ""))
            incident_groups[key].append(log)

    detected_at = datetime.now(timezone.utc).isoformat()
    incidents = []

    for (service, message), occurrences in incident_groups.items():
        # Sort by source-log timestamp so first_seen and last_seen are reliable.
        occurrences = sorted(
            occurrences,
            key=lambda item: item.get("timestamp") or ""
        )
        timestamps = [
            item.get("timestamp")
            for item in occurrences
            if item.get("timestamp")
        ]

        incidents.append({
            "service": service,
            "error_message": message,
            "occurrence_count": len(occurrences),
            "first_seen": timestamps[0] if timestamps else None,
            "last_seen": timestamps[-1] if timestamps else None,
            "detected_at": detected_at,
            "status": "OPEN",
            "severity": "CRITICAL" if len(occurrences) >= 3 else "HIGH",
            "line_numbers": [
                log.get("line_number")
                for log in occurrences
            ]
        })

    incidents.sort(
        key=lambda incident: incident["occurrence_count"],
        reverse=True
    )

    return {
        "total_incidents": len(incidents),
        "incidents": incidents
    }
