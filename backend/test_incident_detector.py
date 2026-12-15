from app.services.log_parser import parse_logs
from app.services.incident_detector import detect_incidents


def test_repeated_errors():
    content = """
2026-12-17 10:01:15 ERROR [PaymentService] Database connection timeout
2026-12-17 10:01:18 ERROR [PaymentService] Database connection timeout
2026-12-17 10:01:20 WARN [PaymentService] Payment retry initiated
2026-12-17 10:01:25 ERROR [PaymentService] Payment transaction failed
2026-12-17 10:01:45 ERROR [UserService] Database query execution failed
"""

    parsed = parse_logs(content)
    result = detect_incidents(parsed["logs"])

    assert result["total_incidents"] == 3

    incidents = result["incidents"]

    # The repeated database timeout should be grouped together
    assert incidents[0]["occurrence_count"] == 2
    assert incidents[0]["service"] == "PaymentService"

    # Two occurrences should have HIGH severity
    assert incidents[0]["severity"] == "HIGH"

    print("Repeated error grouping test passed!")
    print("Total incidents:", result["total_incidents"])
    print("Most frequent incident:", incidents[0])


if __name__ == "__main__":
    test_repeated_errors()