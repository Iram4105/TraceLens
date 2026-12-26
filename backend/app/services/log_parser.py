import re
from datetime import datetime


def parse_log_line(line: str):
    """
    Extract timestamp, severity, service name and message
    from a single application log line while preserving its source text.
    """

    pattern = (
        r"(?P<timestamp>\\d{4}-\\d{2}-\\d{2}\\s+\\d{2}:\\d{2}:\\d{2})"
        r"\\s+(?P<level>ERROR|WARN|WARNING|INFO|DEBUG|TRACE)"
        r"\\s+\\[(?P<service>[^\\]]+)\\]"
        r"\\s+(?P<message>.*)"
    )

    match = re.match(pattern, line.strip(), re.IGNORECASE)

    if not match:
        return None

    data = match.groupdict()

    try:
        datetime.strptime(data["timestamp"], "%Y-%m-%d %H:%M:%S")
    except ValueError:
        return None

    level = data["level"].upper()
    if level == "WARNING":
        level = "WARN"

    return {
        "timestamp": data["timestamp"],
        "level": level,
        "service": data["service"],
        "message": data["message"],
        "raw_line": line
    }


def parse_logs(log_content: str):
    """Parse multiple log lines and retain source line references."""

    parsed_logs = []
    invalid_lines = []

    for line_number, line in enumerate(log_content.splitlines(), start=1):
        if not line.strip():
            continue

        parsed = parse_log_line(line)

        if parsed:
            parsed["line_number"] = line_number
            parsed_logs.append(parsed)
        else:
            invalid_lines.append({
                "line_number": line_number,
                "content": line
            })

    return {
        "logs": parsed_logs,
        "total_lines": len(log_content.splitlines()),
        "parsed_count": len(parsed_logs),
        "invalid_count": len(invalid_lines),
        "invalid_lines": invalid_lines
    }
