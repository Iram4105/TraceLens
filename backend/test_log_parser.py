from app.services.log_parser import parse_log_line, parse_logs


def test_single_log():
    line = "2026-12-17 10:01:15 ERROR [PaymentService] Database connection timeout"

    result = parse_log_line(line)

    assert result is not None
    assert result["level"] == "ERROR"
    assert result["service"] == "PaymentService"
    assert result["message"] == "Database connection timeout"

    print("Single log test passed!")


def test_multiple_logs():
    content = """
2026-12-17 10:01:10 INFO [PaymentService] Payment service started
2026-12-17 10:01:15 ERROR [PaymentService] Database connection timeout
2026-12-17 10:01:20 WARN [PaymentService] Payment retry initiated
"""

    result = parse_logs(content)

    assert result["parsed_count"] == 3
    assert result["invalid_count"] == 0

    print("Multiple logs test passed!")


if __name__ == "__main__":
    test_single_log()
    test_multiple_logs()