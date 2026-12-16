<div align="center">

# 🔎 TraceLens

### AI-Assisted Incident Investigation Platform

**Turn raw application logs into structured insights and actionable incident investigations.**

<p>
  <a href="https://trace-lens-five.vercel.app"><strong>🚀 Live Demo</strong></a>
  &nbsp; · &nbsp;
  <a href="#-demo"><strong>▶ Product Walkthrough</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Iram4105/TraceLens"><strong>⭐ Source Code</strong></a>
</p>

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-232F3E?style=for-the-badge&logo=amazonaws&logoColor=FF9900)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

</div>

---

## ✨ Overview

TraceLens is a cloud-based log analysis and incident investigation platform designed to help developers understand application failures faster. It ingests application log files, parses log entries, groups recurring errors into incidents, suggests probable root causes using explainable rules, and stores log and incident data using AWS services.

> **🚧 Project status — Active development:** The current version supports log-file upload, parsing, rule-based incident detection, explainable root-cause suggestions, and AWS-backed incident data retrieval. Advanced monitoring and AI capabilities in the roadmap are planned, not yet implemented.

## 🎬 Demo

### TraceLens — Product Walkthrough

<video src="https://raw.githubusercontent.com/Iram4105/TraceLens/main/frontend/src/assets/TraceLens-Walkthrough.mp4" controls playsinline preload="metadata" width="100%">
  Your browser does not support embedded video. <a href="https://raw.githubusercontent.com/Iram4105/TraceLens/main/frontend/src/assets/TraceLens-Walkthrough.mp4">Open the TraceLens walkthrough</a>.
</video>

<p align="center">
  <a href="https://trace-lens-five.vercel.app"><strong>🚀 Open Live Demo</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Iram4105/TraceLens"><strong>💻 Source Code</strong></a>
</p>

The walkthrough demonstrates the TraceLens dashboard and its log analysis and incident investigation flow.

## 🧭 Quick Navigation

- [Live Demo & Walkthrough](#-demo)
- [Architecture](#-architecture)
- [Key Features](#-what-tracelens-does)
- [Technology Stack](#-technology-stack)
- [API Overview](#-api-overview)
- [Run Locally](#-run-locally)
- [Configuration](#-configuration)
- [Roadmap](#-planned-functionalities--roadmap)
- [Testing & Security](#-testing)
- [Limitations](#-current-limitations)

## 🏗️ Architecture

We built TraceLens as a four-layer incident investigation application:

1. **Presentation layer** — React dashboard for uploading logs, exploring parsed entries, and reviewing incidents.
2. **Application/API layer** — FastAPI validates uploaded files, parses log content, detects incidents, and generates root-cause suggestions.
3. **Processing layer** — AWS API Gateway invokes AWS Lambda to analyze the stored S3 log object and provide AWS-backed incident data.
4. **Storage layer** — Amazon S3 stores uploaded log files, while Amazon DynamoDB stores incident and upload-summary records.

### System flow

```mermaid
flowchart TD
    U[User] --> FE[React + Vite Dashboard]
    FE -->|Upload .log / .txt| API[FastAPI API]
    API -->|Validate and parse| S3[(Amazon S3)]
    S3 -->|Return object key| GW[Amazon API Gateway]
    GW --> L[AWS Lambda]
    L --> DB[(Amazon DynamoDB)]
    DB -->|Saved incidents and upload summaries| FE
    L -->|Analysis response| FE
```

The current upload flow calls FastAPI first and then calls the AWS `/analyze` endpoint with the S3 object key. Dashboard and history views retrieve saved data through the API Gateway endpoints.

## 🔍 What TraceLens Does

### 1. Upload application logs
- Accepts `.log` and `.txt` files.
- Checks the file extension and rejects empty files in the frontend.
- Backend validates the file type and UTF-8 content.
- Stores the original uploaded file in a private S3 bucket.

### 2. Parse log entries
The current parser extracts:
- Timestamp
- Log level: `ERROR`, `WARN`, `INFO`, `DEBUG`, or `TRACE`
- Service name
- Log message
- Original line number

It also reports invalid or unrecognized log lines.

**Current parser format:** timestamp followed by severity, a service name in square brackets, and a message. For example:

```text
2026-12-17 10:15:30 ERROR [payment-service] Database connection failed
2026-12-17 10:15:31 INFO [auth-service] User login successful
2026-12-17 10:15:32 WARN [order-service] Request latency is high
```

### 3. Detect incidents
- Groups `ERROR` entries by service and exact error message.
- Counts repeated occurrences.
- Records first seen, last seen, and matching line numbers.
- Sorts incidents by occurrence count.
- Assigns the current severity using a simple occurrence rule: three or more occurrences are marked `CRITICAL`; fewer are marked `HIGH`.

This is the current baseline rule and is intended to become configurable.

### 4. Suggest probable root causes
The backend currently uses an explainable keyword/rule-based analyzer. Its categories include:
- Database failure
- Network failure
- Timeout failure
- Memory failure
- Authentication failure
- Payment failure
- Disk failure
- Configuration failure
- Unclassified application failure

For each incident, it returns a probable cause, evidence, a confidence label, and recommended investigation steps.

**Important:** Root-cause analysis in the current version is rule-based. It is not yet a trained machine-learning model or an LLM-based diagnosis. The confidence label describes the available rule and log evidence; it is not a statistically calibrated probability.

### 5. Review saved incident data
The AWS-backed dashboard retrieves:
- Saved incidents
- Upload summary information
- Total parsed log counts
- Incident records

The Incidents page supports searching, severity filtering, refreshing data, and expanding an incident to inspect its details. The Services page presents service-related information from the available AWS data.

## ✅ Current Features

| Feature | Current capability |
|---|---|
| Log upload | Upload `.log` and `.txt` files |
| Input validation | File extension, empty-file and UTF-8 validation |
| Log parsing | Timestamp, level, service, message and line number |
| Invalid-line reporting | Counts and reports unrecognized lines |
| Incident detection | Groups repeated ERROR messages by service |
| Severity classification | Occurrence-based HIGH / CRITICAL baseline |
| Root-cause suggestions | Explainable keyword-based rules |
| Evidence | Matching log evidence and line references |
| S3 storage | Stores original uploaded log files |
| AWS processing | API Gateway and Lambda analysis flow |
| Persistent data | DynamoDB incident and upload-summary records |
| Dashboard | Incident totals, severity summary and recent incidents |
| Incident explorer | Search, severity filter, refresh and investigation details |
| Services view | Service-related incident information |

## 🧰 Technology Stack

### Frontend
- **React** — component-based user interface
- **Vite** — frontend build tool and development server
- **Tailwind CSS** — styling
- **React Router** — page navigation
- **Axios** — HTTP requests
- **Lucide React** — icons
- **Recharts** — charting dependency for dashboard visualizations

### Backend
- **Python**
- **FastAPI** — REST API
- **Uvicorn** — ASGI server
- **Boto3** — AWS SDK for Python
- **python-multipart** — file upload handling
- **python-dotenv** — local environment configuration

### AWS Cloud
- **Amazon S3** — uploaded log-file storage
- **AWS Lambda** — serverless log processing
- **Amazon API Gateway** — HTTP API endpoints
- **Amazon DynamoDB** — incident and upload-summary persistence
- **AWS IAM** — service permissions and access control
- **AWS Elastic Beanstalk** — planned/current backend hosting target; deployment must be verified before treating it as production-live

### Deployment and Development
- **Vercel** — frontend hosting
- **Git and GitHub** — source control
- **Windows / PowerShell** — local development environment

## 🔌 API Overview

The current application uses these endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | FastAPI service information |
| GET | `/health` | FastAPI health check |
| POST | `/api/logs/analyze` | Validate, parse, analyze and upload a log file |
| POST | `/analyze` | API Gateway endpoint that sends an S3 object key for Lambda processing |
| GET | `/incidents` | Retrieve saved incident records |
| GET | `/uploads` | Retrieve upload summary information |

The last four endpoints are exposed through the configured API Gateway base URL. Request and response schemas should be confirmed against the deployed API before integrating external clients.

## ⚙️ Run Locally

### Prerequisites
- Python 3.11 or newer (the deployment environment is configured for Python 3.12)
- Node.js and npm
- An AWS account and an S3 bucket
- AWS credentials configured locally, or an appropriate AWS IAM role in the hosting environment

### 1. Clone the repository

```bash
git clone https://github.com/Iram4105/TraceLens.git
cd TraceLens
```

### 2. Configure the backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

**Windows PowerShell**
```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux**
```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create `backend/.env` for local configuration:

```env
AWS_DEFAULT_REGION=ap-southeast-2
S3_BUCKET_NAME=your-private-s3-bucket-name
```

Configure AWS credentials using an AWS-supported method, such as the AWS CLI profile or environment credentials. Do not commit access keys or the `.env` file to GitHub.

Start FastAPI from the `backend` directory:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend URLs:
- API root: http://127.0.0.1:8000/
- Health: http://127.0.0.1:8000/health
- Interactive API documentation: http://127.0.0.1:8000/docs

### 3. Configure the frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://127.0.0.1:8000
VITE_AWS_API_URL=https://p2ye9xicge.execute-api.ap-southeast-2.amazonaws.com
```

Start the Vite development server:

```bash
npm run dev
```

Open http://localhost:5173.

For a production frontend deployment, set `VITE_API_URL` to the deployed FastAPI base URL and `VITE_AWS_API_URL` to the API Gateway base URL in the hosting provider's environment-variable settings, then rebuild/redeploy the frontend.

## 🔐 Configuration

| Variable | Used by | Description |
|---|---|---|
| `AWS_DEFAULT_REGION` | Backend | AWS region, currently `ap-southeast-2` |
| `S3_BUCKET_NAME` | Backend | Private S3 bucket for uploaded logs |
| `FRONTEND_ORIGINS` | Backend | Comma-separated allowed frontend origins for CORS |
| `VITE_API_URL` | Frontend | FastAPI base URL |
| `VITE_AWS_API_URL` | Frontend | API Gateway base URL |

Never expose AWS credentials in frontend variables. Vite variables prefixed with `VITE_` are bundled into client-side code and are public.

## 🗺️ Planned Functionalities / Roadmap

The following are proposed additions. They are **not represented as completed features**.

### Phase 1 — Strengthen the current product
- [ ] Responsive mobile navigation and improved mobile layouts
- [ ] Real dashboard charts and incident trends
- [ ] Clean up component names, configuration and repository structure
- [ ] Improve API error handling and upload-size validation
- [ ] Add automated backend and frontend tests
- [ ] Add persistent log-history browsing

### Phase 2 — Incident management
- [ ] Incident lifecycle: Open, Acknowledged, Investigating and Resolved
- [ ] Assign incidents to users or teams
- [ ] Add investigation notes and activity history
- [ ] Configurable severity and incident grouping rules
- [ ] Incident timeline and resolution tracking

### Phase 3 — Advanced investigation
- [ ] Improved root-cause analysis using correlated log evidence
- [ ] AI/LLM-assisted explanations with citations to actual log evidence
- [ ] Distributed tracing using trace IDs
- [ ] Service dependency graph and cascading-failure analysis
- [ ] Advanced historical log search and filtering

### Phase 4 — Monitoring and alerts
- [ ] Real-time incident notifications
- [ ] Email and Slack integrations
- [ ] Configurable alert thresholds
- [ ] Service health and performance metrics
- [ ] Latency, throughput and error-rate monitoring

### Phase 5 — Security and scale
- [ ] User authentication and role-based access control
- [ ] Multi-user workspaces
- [ ] Asynchronous processing with SQS and dead-letter queues
- [ ] CloudWatch dashboards, alarms and operational monitoring
- [ ] Log retention and lifecycle policies
- [ ] CI/CD using GitHub Actions

### Phase 6 — Reporting
- [ ] Downloadable incident reports
- [ ] PDF export
- [ ] Incident analytics and recurring-failure reports
- [ ] Team and service-level performance summaries

## 🧪 Testing

The following local checks have been run during development:
- Log parser test script
- Incident detector test script
- Root-cause analyzer test script
- Python syntax compilation for the FastAPI entry point
- Dependency consistency check using `pip check`
- Frontend production build using `npm run build`

These checks do not replace end-to-end tests against the deployed AWS services. A full deployment smoke test should verify upload, S3 storage, Lambda processing, DynamoDB persistence, and dashboard retrieval.

## 🛡️ Security Notes

- Keep the S3 bucket private.
- Use IAM roles for AWS workloads instead of hard-coded access keys.
- Never commit `.env`, credentials, tokens, or private log files.
- Restrict CORS to the actual frontend domains in production.
- Add authentication and authorization before using the platform with sensitive or multi-user logs.
- Treat uploaded logs as potentially sensitive; define retention, access and deletion policies before production use.

## ⚠️ Current Limitations

- The parser currently supports a specific timestamp/severity/service log format; arbitrary log formats are not automatically detected.
- Incident grouping currently uses exact service and error-message matches.
- Current severity classification is based on occurrence count, not business impact.
- Root-cause suggestions use keyword rules rather than a trained AI model.
- The current dashboard is not yet a full real-time observability system.
- Authentication, team collaboration, alert delivery and distributed tracing are roadmap items.
- Production backend availability and the complete AWS upload-to-dashboard flow must be verified in the target environment.

## 📁 Repository Structure

```text
TraceLens/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   └── services/
│   │       ├── log_parser.py
│   │       ├── incident_detector.py
│   │       ├── root_cause_analyzer.py
│   │       └── s3_service.py
│   ├── requirements.txt
│   └── Procfile
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

This is a high-level view of the main application files; additional frontend components, configuration and test files may also exist.

## 🤝 Contributing

Contributions and suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make focused changes and add tests where possible.
4. Run backend checks and `npm run build`.
5. Open a pull request describing the change.

## 📄 License

No license has been specified yet. Unless a license is added to this repository, standard copyright applies and reuse/redistribution permissions are not explicitly granted.

## 👩‍💻 Author

**TraceLens** — built as a cloud and software engineering project to explore log analysis, incident detection, explainable root-cause investigation and AWS-based application architecture.

- GitHub: [Iram4105](https://github.com/Iram4105)
- Repository: [Iram4105/TraceLens](https://github.com/Iram4105/TraceLens)
