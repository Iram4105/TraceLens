import re
from datetime import datetime

# Supports TraceLens sample format, ISO-8601 application logs, and common
# Python/Java-style timestamped logs. Unknown lines remain available as raw evidence.
PATTERNS = [
    re.compile(
        r"^(?P<timestamp>\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)"
        r"\s+(?P<level>TRACE|DEBUG|INFO|WARN|WARNING|ERROR|FATAL|CRITICAL)"
        r"\s+\[(?P<service>[^\]]+)\]\s+(?P<message>.*)$", re.I
    ),
    re.compile(
        r"^(?P<timestamp>\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)"
        r"\s+(?P<level>TRACE|DEBUG|INFO|WARN|WARNING|ERROR|FATAL|CRITICAL)"
        r"\s+(?:\[(?P<bracket_service>[^\]]+)\]\s+)?(?P<message>.*)$", re.I
    ),
    re.compile(
        r"^(?P<timestamp>\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:,\d{3})?)"
        r"\s+(?P<level>TRACE|DEBUG|INFO|WARN|WARNING|ERROR|FATAL|CRITICAL)"
        r"\s+(?P<service>[\w.$/-]+)\s+-\s+(?P<message>.*)$", re.I
    ),
]
LEVEL_MAP = {"WARNING": "WARN", "FATAL": "CRITICAL"}


def parse_log_line(line: str):
    """Parse common timestamped log formats without altering source text."""
    raw = line.rstrip("\r\n")
    for pattern in PATTERNS:
        match = pattern.match(raw.strip())
        if not match:
            continue
        data = match.groupdict()
        timestamp = data.get("timestamp")
        service = data.get("service") or data.get("bracket_service") or "Unknown"
        message = data.get("message") or ""
        try:
            normalized_timestamp = timestamp.replace("Z", "+00:00")
            datetime.fromisoformat(normalized_timestamp.replace(",", "."))
        except ValueError:
            continue
        level = (data.get("level") or "INFO").upper()
        level = LEVEL_MAP.get(level, level)
        return {
            "timestamp": timestamp,
            "level": level,
            "service": service.strip(),
            "message": message.strip(),
            "raw_line": raw
        }
    return None


def parse_logs(log_content: str):
    """Parse log entries, retain one-based source positions and attach stack traces."""
    parsed_logs = []
    invalid_lines = []
    lines = log_content.splitlines()

    for line_number, line in enumerate(lines, start=1):
        if not line.strip():
            continue
        parsed = parse_log_line(line)
        if parsed:
            parsed["line_number"] = line_number
            parsed["stack_trace"] = []
            parsed_logs.append(parsed)
        else:
            # Continuation lines (stack traces) belong to the previous parsed event.
            if parsed_logs and (
                line[:1].isspace() or line.lstrip().startswith(("at ", "Caused by:", "Traceback", "File "))
            ):
                parsed_logs[-1]["stack_trace"].append({
                    "line_number": line_number, "raw_line": line
                })
            else:
                invalid_lines.append({"line_number": line_number, "content": line})

    return {
        "logs": parsed_logs,
        "total_lines": len(lines),
        "parsed_count": len(parsed_logs),
        "invalid_count": len(invalid_lines),
        "invalid_lines": invalid_lines
    }
