from collections import defaultdict, Counter


def detect_incidents(logs):
    """
    Group ERROR logs by service and error message.
    Each group represents a potential incident.
    """

    incident_groups = defaultdict(list)

    # Consider only ERROR logs
    for log in logs:
        if log["level"] == "ERROR":

            # Same service + same error message = same incident
            key = (
                log["service"],
                log["message"]
            )

            incident_groups[key].append(log)

    incidents = []

    for (service, message), occurrences in incident_groups.items():

        incidents.append({
            "service": service,
            "error_message": message,
            "occurrence_count": len(occurrences),
            "first_seen": occurrences[0]["timestamp"],
            "last_seen": occurrences[-1]["timestamp"],
            "severity": "CRITICAL" if len(occurrences) >= 3 else "HIGH",
            "line_numbers": [
                log.get("line_number")
                for log in occurrences
            ]
        })

    # Show most frequent incidents first
    incidents.sort(
        key=lambda incident: incident["occurrence_count"],
        reverse=True
    )

    return {
        "total_incidents": len(incidents),
        "incidents": incidents
    }