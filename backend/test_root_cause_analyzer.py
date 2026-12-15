
from app.services.root_cause_analyzer import analyze_root_causes

logs = [
    {
        "timestamp": "2026-12-15 10:00:01",
        "level": "ERROR",
        "service": "auth-service",
        "message": "Database connection failed",
        "line_number": 2
    },
    {
        "timestamp": "2026-12-15 10:00:05",
        "level": "ERROR",
        "service": "auth-service",
        "message": "Database connection failed",
        "line_number": 3
    },
    {
        "timestamp": "2026-12-15 10:00:08",
        "level": "ERROR",
        "service": "auth-service",
        "message": "Database connection failed",
        "line_number": 4
    }
]

incidents = [
    {
        "service": "auth-service",
        "error_message": "Database connection failed",
        "occurrence_count": 3
    }
]

results = analyze_root_causes(logs, incidents)

for result in results:
    print("\nROOT CAUSE:", result["probable_root_cause"])
    print("CATEGORY:", result["category"])
    print("CONFIDENCE:", result["confidence"])
    print("EVIDENCE:")

    for evidence in result["evidence"]:
        print("-", evidence)

    print("RECOMMENDATION:")
    print(result["recommendation"])

assert results[0]["confidence"] == "HIGH"
assert len(results[0]["evidence"]) >= 4
assert results[0]["category"] == "Database Failure"

print("\nAll root cause tests passed!")
