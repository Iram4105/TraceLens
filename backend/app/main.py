import os

from fastapi import FastAPI, UploadFile, File, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from app.services.log_parser import parse_logs
from app.services.incident_detector import detect_incidents
from app.services.root_cause_analyzer import analyze_root_causes
from app.services.evidence_explorer import build_incident_evidence
from app.services.s3_service import upload_log_file, create_log_download_url


app = FastAPI(
    title="TraceLens API",
    description="AI-powered incident investigation platform",
    version="1.2.0"
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "application": "TraceLens",
        "message": "Welcome to TraceLens API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "backend": "FastAPI",
        "application": "TraceLens"
    }


@app.get("/api/logs/download")
def get_original_log_download(object_key: str = Query(..., min_length=6, max_length=1024)):
    """Return a short-lived URL for an uploaded TraceLens log file."""
    if not object_key.startswith("logs/") or ".." in object_key.split("/"):
        raise HTTPException(status_code=400, detail="Invalid log object key")
    try:
        url = create_log_download_url(object_key)
        return {"download_url": url, "expires_in_seconds": 300}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        print(f"S3 download URL failed: {type(exc).__name__}")
        raise HTTPException(status_code=502, detail="Unable to retrieve original log file")


@app.post("/api/logs/analyze")
async def analyze_logs(file: UploadFile = File(...)):
    filename = file.filename or ""

    if not filename.lower().endswith((".log", ".txt")):
        raise HTTPException(status_code=400, detail="Only .log and .txt files are supported")

    try:
        content = await file.read()
        log_content = content.decode("utf-8")

        try:
            s3_result = upload_log_file(file_content=content, filename=filename)
        except Exception as exc:
            print(f"S3 upload failed: {type(exc).__name__}")
            raise HTTPException(status_code=502, detail="Unable to store the log file in AWS S3")

        parsed_result = parse_logs(log_content)
        incident_result = detect_incidents(parsed_result["logs"])
        root_causes = analyze_root_causes(parsed_result["logs"], incident_result["incidents"])

        # Attach source-linked evidence to each incident. Exact error matches are
        # supporting evidence; nearby same-service events are contextual unless
        # they contain a recognized recovery signal.
        for incident in incident_result["incidents"]:
            incident["evidence"] = build_incident_evidence(parsed_result["logs"], incident)
            incident["source_file"] = {
                "provider": "AWS S3",
                "bucket": s3_result["bucket"],
                "object_key": s3_result["key"]
            }

        return {
            "filename": filename,
            "storage": {
                "provider": "AWS S3",
                "bucket": s3_result["bucket"],
                "object_key": s3_result["key"],
                "stored": s3_result["success"]
            },
            "summary": {
                "total_lines": parsed_result["total_lines"],
                "parsed_logs": parsed_result["parsed_count"],
                "invalid_logs": parsed_result["invalid_count"],
                "total_incidents": incident_result["total_incidents"]
            },
            "logs": parsed_result["logs"],
            "incidents": incident_result["incidents"],
            "root_cause_analysis": root_causes
        }

    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File must contain valid UTF-8 text")
    except HTTPException:
        raise
    except Exception as exc:
        print(f"Log analysis failed: {type(exc).__name__}")
        raise HTTPException(status_code=500, detail="Log analysis failed. Check backend logs.")
    finally:
        await file.close()
