import os
import uuid
from pathlib import Path

import boto3
from dotenv import load_dotenv
from botocore.exceptions import ClientError, BotoCoreError

# Load environment variables from backend/.env
BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env")

AWS_REGION = os.getenv("AWS_DEFAULT_REGION")
S3_BUCKET_NAME = os.getenv("S3_BUCKET_NAME")


def get_s3_client():
    """Create an authenticated S3 client."""
    if not AWS_REGION:
        raise ValueError("AWS_DEFAULT_REGION is missing from .env")

    return boto3.client("s3", region_name=AWS_REGION)


def check_s3_connection():
    """Verify that TraceLens can access its S3 bucket."""
    if not S3_BUCKET_NAME:
        raise ValueError("S3_BUCKET_NAME is missing from .env")

    try:
        client = get_s3_client()
        client.head_bucket(Bucket=S3_BUCKET_NAME)

        return {
            "connected": True,
            "bucket": S3_BUCKET_NAME,
            "region": AWS_REGION
        }

    except (ClientError, BotoCoreError) as error:
        raise RuntimeError(f"S3 connection failed: {error}") from error


def upload_log_file(file_content: bytes, filename: str):
    """Upload a log file to the private TraceLens S3 bucket."""
    if not S3_BUCKET_NAME:
        raise ValueError("S3_BUCKET_NAME is missing from .env")

    safe_filename = Path(filename).name
    object_key = f"logs/{uuid.uuid4().hex}_{safe_filename}"

    try:
        client = get_s3_client()

        client.put_object(
            Bucket=S3_BUCKET_NAME,
            Key=object_key,
            Body=file_content,
            ContentType="text/plain"
        )

        return {
            "success": True,
            "bucket": S3_BUCKET_NAME,
            "key": object_key
        }

    except (ClientError, BotoCoreError) as error:
        raise RuntimeError(f"S3 upload failed: {error}") from error