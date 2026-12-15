
import os

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.services.log_parser import parse_logs
from app.services.incident_detector import detect_incidents
from app.services.root_cause_analyzer import analyze_root_causes
from app.services.s3_service import upload_log_file


app = FastAPI(
    title="TraceLens API",
    description="AI-powered incident investigation platform",
    version="1.1.0"
)


# CORS configuration: local development + production frontend
allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173"
    ).split(",")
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


@app.post("/api/logs/analyze")
async def analyze_logs(file: UploadFile = File(...)):

    filename = file.filename or ""

    # Validate file extension
    if not filename.lower().endswith((".log", ".txt")):
        raise HTTPException(
            status_code=400,
            detail="Only .log and .txt files are supported"
        )

    try:
        # Step 1: Read uploaded file
        content = await file.read()

        # Step 2: Validate UTF-8 content
        log_content = content.decode("utf-8")

        # Step 3: Store original log file in AWS S3
        try:
            s3_result = upload_log_file(
                file_content=content,
                filename=filename
            )

        except Exception as exc:
            print(f"S3 upload failed: {type(exc).__name__}")

            raise HTTPException(
                status_code=502,
                detail="Unable to store the log file in AWS S3"
            )

        # Step 4: Parse logs
        parsed_result = parse_logs(log_content)

        # Step 5: Detect incidents
        incident_result = detect_incidents(
            parsed_result["logs"]
        )

        # Step 6: Analyze probable root causes
        root_causes = analyze_root_causes(
            parsed_result["logs"],
            incident_result["incidents"]
        )

        # Step 7: Return complete analysis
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
        raise HTTPException(
            status_code=400,
            detail="File must contain valid UTF-8 text"
        )

    except HTTPException:
        raise

    except Exception as exc:
        print(f"Log analysis failed: {type(exc).__name__}")

        raise HTTPException(
            status_code=500,
            detail="Log analysis failed. Check backend logs."
        )

    finally:
        await file.close()
