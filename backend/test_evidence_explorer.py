from app.services.log_parser import parse_log_line, parse_logs
from app.services.evidence_explorer import build_incident_evidence


def test_single_log_preserves_original_source_line():
    line = "2026-12-17 10:01:15 ERROR [PaymentService] Database connection timeout"
    result = parse_log_line(line)
    assert result is not None
    assert result["level"] == "ERROR"
    assert result["service"] == "PaymentService"
    assert result["message"] == "Database connection timeout"
    assert result["raw_line"] == line


def test_multiple_logs_keep_original_line_numbers():
    content = (
        "2026-12-17 10:01:10 INFO [PaymentService] Payment service started\n"
        "\n"
        "2026-12-17 10:01:15 ERROR [PaymentService] Database connection timeout\n"
        "2026-12-17 10:01:20 WARN [PaymentService] Payment retry initiated"
    )
    result = parse_logs(content)
    assert result["parsed_count"] == 3
    assert result["invalid_count"] == 0
    assert [log["line_number"] for log in result["logs"]] == [1, 3, 4]


def test_incident_evidence_includes_supporting_and_contextual_lines():
    parsed = parse_logs(
        "2026-12-17 10:01:10 INFO [PaymentService] Payment service started\n"
        "2026-12-17 10:01:15 ERROR [PaymentService] Database connection timeout\n"
        "2026-12-17 10:01:20 WARN [PaymentService] Payment retry initiated\n"
        "2026-12-17 10:01:25 INFO [PaymentService] Database connection restored"
    )
    incident = {
        "service": "PaymentService",
        "error_message": "Database connection timeout",
        "line_numbers": [2]
    }
    evidence = build_incident_evidence(parsed["logs"], incident, context_lines=2)
    assert [entry["line_number"] for entry in evidence] == [1, 2, 3, 4]
    assert evidence[1]["classification"] == "SUPPORTING"
    assert evidence[0]["classification"] == "CONTEXTUAL"
    assert evidence[2]["classification"] == "CONTEXTUAL"
    assert evidence[3]["classification"] == "CONTRADICTING"
