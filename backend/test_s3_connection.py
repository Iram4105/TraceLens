from pathlib import Path

from app.services.s3_service import (
    check_s3_connection,
    upload_log_file
)

if __name__ == "__main__":
    # Check AWS connection
    connection = check_s3_connection()
    print("S3 CONNECTION SUCCESSFUL!")

    # Read existing sample log
    log_path = Path("sample-data/application.log")
    file_content = log_path.read_bytes()

    # Upload to S3
    result = upload_log_file(
        file_content=file_content,
        filename=log_path.name
    )

    print("\nLOG UPLOAD SUCCESSFUL!")
    print("Bucket:", result["bucket"])
    print("S3 Object Key:", result["key"])