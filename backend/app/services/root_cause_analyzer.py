
import re


# Root-cause detection rules
ROOT_CAUSE_RULES = [
    {
        "category": "Database Failure",
        "keywords": [
            "database", "connection failed",
            "sql", "query failed", "db connection", "mysql",
            "postgres", "mongodb", "deadlock", "connection pool"
        ],
        "cause": "Probable database connectivity or query failure",
        "recommendation": (
            "1. Check database availability and server status.\n"
            "2. Verify database credentials and connection strings.\n"
            "3. Inspect connection pool limits.\n"
            "4. Review slow queries, locks and database logs."
        )
    },
    {
        "category": "Network Failure",
        "keywords": [
            "network", "connection reset", "connection refused",
            "host unreachable", "dns", "socket", "network unreachable"
        ],
        "cause": "Probable network connectivity failure",
        "recommendation": (
            "1. Check network connectivity between services.\n"
            "2. Verify DNS resolution and endpoint configuration.\n"
            "3. Inspect firewall and security group rules.\n"
            "4. Check connection resets and packet loss."
        )
    },
    {
        "category": "Timeout Failure",
        "keywords": [
            "timeout", "timed out", "deadline exceeded",
            "request expired"
        ],
        "cause": "Probable service timeout or slow dependency",
        "recommendation": (
            "1. Inspect service response latency.\n"
            "2. Check downstream dependency performance.\n"
            "3. Review timeout configurations.\n"
            "4. Investigate slow database queries and network delays."
        )
    },
    {
        "category": "Memory Failure",
        "keywords": [
            "out of memory", "memory", "heap",
            "memory exhausted", "allocation failed"
        ],
        "cause": "Probable memory exhaustion",
        "recommendation": (
            "1. Inspect application memory utilization.\n"
            "2. Review heap usage and garbage collection.\n"
            "3. Check for memory leaks.\n"
            "4. Evaluate available server memory."
        )
    },
    {
        "category": "Authentication Failure",
        "keywords": [
            "authentication", "unauthorized", "invalid token",
            "access denied", "forbidden", "credential"
        ],
        "cause": "Probable authentication or authorization failure",
        "recommendation": (
            "1. Verify user credentials and access tokens.\n"
            "2. Check token expiration.\n"
            "3. Review IAM roles and permissions.\n"
            "4. Inspect authentication service availability."
        )
    },
    {
        "category": "Payment Failure",
        "keywords": [
            "payment", "transaction failed",
            "payment gateway", "payment declined"
        ],
        "cause": "Probable payment processing failure",
        "recommendation": (
            "1. Check payment gateway availability.\n"
            "2. Inspect transaction status and gateway responses.\n"
            "3. Verify payment request parameters.\n"
            "4. Check downstream payment dependencies."
        )
    },
    {
        "category": "Disk Failure",
        "keywords": [
            "disk full", "no space left", "storage full",
            "disk failure", "write failed"
        ],
        "cause": "Probable disk or storage capacity failure",
        "recommendation": (
            "1. Check available disk space.\n"
            "2. Inspect storage utilization and write permissions.\n"
            "3. Review application logs and temporary files.\n"
            "4. Verify storage volume health."
        )
    },
    {
        "category": "Configuration Failure",
        "keywords": [
            "configuration", "config error",
            "missing environment variable", "invalid config",
            "file not found", "missing configuration"
        ],
        "cause": "Probable application configuration failure",
        "recommendation": (
            "1. Verify environment variables.\n"
            "2. Check configuration file paths and values.\n"
            "3. Review recent deployment changes.\n"
            "4. Validate application startup configuration."
        )
    }
]


def normalize(value):
    """Normalize text for consistent comparisons."""
    return re.sub(r"\s+", " ", str(value or "").strip().lower())


def find_matching_logs(logs, incident):
    """Find actual log entries related to an incident."""

    service = normalize(incident.get("service"))
    error = normalize(incident.get("error_message"))

    matching = []

    for log in logs:
        log_service = normalize(log.get("service"))
        log_message = normalize(log.get("message"))

        if log_service != service:
            continue

        if error and log_message and error == log_message:
                matching.append(log)

    return matching


def analyze_root_causes(logs, incidents):
    """Analyze incidents using keyword rules and actual log evidence."""

    results = []

    for incident in incidents:

        message = normalize(incident.get("error_message"))
        service = incident.get("service", "Unknown")
        count = incident.get("occurrence_count", 1)

        try:
            count = int(count)
        except (TypeError, ValueError):
            count = 1

        matching_logs = find_matching_logs(logs, incident)

        matched_rule = None

        # Identify the most relevant matching category.
        for rule in ROOT_CAUSE_RULES:
            if any(keyword in message for keyword in rule["keywords"]):
                matched_rule = rule
                break

        if matched_rule:
            cause = matched_rule["cause"]
            category = matched_rule["category"]
            recommendation = matched_rule["recommendation"]
        else:
            cause = "Unclassified application-level failure"
            category = "Application Failure"
            recommendation = (
                "1. Inspect the complete application stack trace.\n"
                "2. Review recent code and deployment changes.\n"
                "3. Check dependent services.\n"
                "4. Examine surrounding logs for additional context."
            )

        # Confidence is based on the available evidence,
        # not simply on how many times an error occurred.
        if matched_rule and len(matching_logs) > 0:
            confidence = "HIGH"
        elif matched_rule:
            confidence = "MEDIUM"
        else:
            confidence = "LOW"

        evidence = [
            f"Service: {service}",
            f"Observed occurrences: {count}"
        ]

        if matched_rule:
            evidence.append(
                f"Matched category: {category}"
            )

        if matching_logs:
            evidence.append(
                f"Actual matching log entries found: {len(matching_logs)}"
            )

            # Include up to five real log entries as evidence.
            for log in matching_logs[:5]:
                timestamp = log.get("timestamp", "Unknown time")
                line_number = log.get("line_number", "Unknown")
                log_message = log.get("message", "")

                evidence.append(
                    f"Line {line_number} [{timestamp}]: {log_message}"
                )
        else:
            evidence.append(
                "No matching parsed log entries were available."
            )

        results.append({
            "service": service,
            "error": incident.get("error_message", "Unknown error"),
            "category": category,
            "probable_root_cause": cause,
            "confidence": confidence,
            "occurrences": count,
            "evidence": evidence,
            "recommendation": recommendation
        })

    return results
