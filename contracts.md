# API Contracts & Implementation Plan

## Overview
Backend akan mengintegrasikan MCP Server (https://github.com/cyproxio/mcp-for-security/) dengan Gemini CLI sebagai AI agent untuk menjalankan pentest tools secara otomatis.

## Architecture
```
Frontend -> Backend API -> Job Queue -> Gemini CLI -> MCP Server -> Security Tools (nmap, nuclei, sqlmap, etc)
                    |
                    v
                MongoDB (jobs, findings, logs)
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register user baru
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user info

### Jobs (Scans)
- `POST /api/jobs` - Create new scan job
- `GET /api/jobs` - Get all jobs (with filters)
- `GET /api/jobs/{job_id}` - Get job details
- `DELETE /api/jobs/{job_id}` - Delete job
- `POST /api/jobs/{job_id}/stop` - Stop running job
- `POST /api/jobs/{job_id}/pause` - Pause job
- `POST /api/jobs/{job_id}/resume` - Resume paused job
- `POST /api/jobs/{job_id}/rerun` - Re-run job

### Logs
- `GET /api/jobs/{job_id}/logs` - Get real-time logs (SSE or polling)
- `GET /api/jobs/{job_id}/logs/stream` - Stream logs (WebSocket alternative)

### Reports
- `GET /api/reports/{job_id}` - Get full report
- `GET /api/reports/{job_id}/findings` - Get all findings
- `GET /api/reports/{job_id}/findings/{finding_id}` - Get specific finding
- `PATCH /api/reports/{job_id}/findings/{finding_id}` - Update finding status
- `GET /api/reports/{job_id}/export` - Export report (PDF/JSON/HTML)

### Templates
- `GET /api/templates` - Get all templates
- `POST /api/templates` - Create template
- `PUT /api/templates/{template_id}` - Update template
- `DELETE /api/templates/{template_id}` - Delete template

### Settings
- `GET /api/settings` - Get system settings
- `PUT /api/settings` - Update settings
- `GET /api/settings/allowlist` - Get allowlist
- `PUT /api/settings/allowlist` - Update allowlist

### Stats
- `GET /api/stats/dashboard` - Get dashboard statistics
- `GET /api/stats/jobs` - Get job statistics

## Data Models

### User
```python
{
    "id": "uuid",
    "username": "string",
    "email": "string",
    "password_hash": "string",
    "role": "admin|operator|reviewer",
    "created_at": "datetime"
}
```

### Job
```python
{
    "id": "uuid",
    "target": "string (domain/IP)",
    "mode": "fast|deep",
    "template_id": "uuid",
    "status": "queued|running|completed|failed|cancelled|paused",
    "owner_id": "uuid",
    "started_at": "datetime",
    "finished_at": "datetime|null",
    "duration": "string",
    "config": {
        "custom_flags": "string",
        "exclude_paths": "list[string]",
        "max_duration": "int (hours)",
        "rate_limit": "int"
    },
    "legal_accepted": "bool",
    "legal_doc_url": "string|null",
    "pipeline_status": [
        {"step": "recon", "status": "completed", "duration": "5m 20s"},
        {"step": "scanning", "status": "running", "duration": "2m 15s"}
    ],
    "findings_count": {
        "high": 0,
        "medium": 0,
        "low": 0,
        "info": 0
    },
    "created_at": "datetime",
    "updated_at": "datetime"
}
```

### Finding
```python
{
    "id": "uuid",
    "job_id": "uuid",
    "title": "string",
    "severity": "high|medium|low|info",
    "cvss": "float",
    "endpoints": ["string"],
    "description": "string",
    "evidence": {
        "request": "string",
        "response": "string",
        "tool": "string",
        "raw_output": "string"
    },
    "remediation": "string",
    "references": ["string"],
    "status": "open|resolved|false_positive",
    "detected_at": "datetime",
    "resolved_at": "datetime|null",
    "created_at": "datetime"
}
```

### Template
```python
{
    "id": "uuid",
    "name": "string",
    "mode": "fast|deep",
    "description": "string",
    "tools": ["httpx", "nmap", "nuclei"],
    "estimated_duration": "string",
    "flags": {
        "httpx": "string",
        "nmap": "string"
    },
    "created_at": "datetime"
}
```

### Log
```python
{
    "id": "uuid",
    "job_id": "uuid",
    "timestamp": "datetime",
    "tool": "string",
    "level": "info|success|warning|error",
    "message": "string"
}
```

## MCP Server Integration

### Setup MCP Server
1. Clone repo: `git clone https://github.com/cyproxio/mcp-for-security/`
2. Install dependencies: `pip install -r requirements.txt`
3. Configure MCP server with security tools paths
4. Start MCP server: `python mcp_server.py`

### Gemini CLI Configuration
1. Install Gemini CLI SDK
2. Configure with API key
3. Create MCP client configuration for Gemini
4. Set up tool calling interface

### Tool Pipeline Flow
1. Job created -> Backend queues job
2. Worker picks job -> Initialize Gemini CLI with MCP server
3. Gemini executes tools based on template:
   - Fast mode: httpx -> nmap (quick) -> nuclei (high severity) -> dalfox
   - Deep mode: httpx -> nmap (full) -> nuclei (all) -> sqlmap -> katana -> nikto
4. Each tool output -> Parse -> Store findings + logs
5. Generate report -> Mark job completed

### Gemini Prompt Template
```
You are a professional penetration tester. Execute security assessment on target: {target}
Mode: {mode}
Template: {template_name}

Execute these tools in sequence:
{tool_list}

For each finding:
1. Validate the vulnerability
2. Determine severity (CVSS score)
3. Provide remediation steps
4. Document evidence (request/response)

Return structured JSON output for each finding.
```

## Mock Data Replacement Plan

### Frontend Files to Update
1. `mock.js` -> Remove and replace with API calls
2. `AuthContext.js` -> Update login/register to call `/api/auth/*`
3. `Dashboard.jsx` -> Fetch from `/api/stats/dashboard` and `/api/jobs`
4. `CreateScan.jsx` -> POST to `/api/jobs` and GET `/api/templates`
5. `JobMonitor.jsx` -> GET `/api/jobs/{id}` and `/api/jobs/{id}/logs`
6. `ReportViewer.jsx` -> GET `/api/reports/{id}` and `/api/reports/{id}/findings`
7. `History.jsx` -> GET `/api/jobs` with filters
8. `Settings.jsx` -> GET/PUT `/api/templates` and `/api/settings`

## Backend Implementation Steps

### Phase 1: Core Backend
- [x] Create MongoDB models
- [ ] Implement authentication (JWT)
- [ ] Create CRUD endpoints for jobs
- [ ] Create CRUD endpoints for templates
- [ ] Implement basic logging

### Phase 2: MCP Integration
- [ ] Setup MCP server
- [ ] Configure Gemini CLI
- [ ] Create job worker system
- [ ] Implement tool execution pipeline
- [ ] Parse tool outputs to findings

### Phase 3: Advanced Features
- [ ] Real-time log streaming
- [ ] Report generation (PDF/JSON/HTML)
- [ ] Allowlist/denylist validation
- [ ] Rate limiting
- [ ] Webhook notifications
- [ ] Audit logging

### Phase 4: Frontend Integration
- [ ] Replace all mock data with API calls
- [ ] Add error handling
- [ ] Add loading states
- [ ] Test end-to-end flow

## Security Considerations
1. Validate all targets against allowlist before execution
2. Sanitize all inputs to prevent command injection
3. Run tools in sandboxed environment
4. Rate limit API calls
5. Encrypt sensitive data (credentials, API keys)
6. Implement proper RBAC
7. Audit all actions
8. Legal attestation requirement enforcement

## Environment Variables Required
```
# MongoDB
MONGO_URL=mongodb://localhost:27017
DB_NAME=pentest_automation

# JWT
JWT_SECRET=your-secret-key
JWT_ALGORITHM=HS256
JWT_EXPIRATION=24h

# Gemini API
GOOGLE_API_KEY=your-gemini-api-key

# MCP Server
MCP_SERVER_URL=http://localhost:8080
MCP_SERVER_API_KEY=mcp-server-key

# System
MAX_CONCURRENT_JOBS=5
DEFAULT_TIMEOUT_HOURS=4
RATE_LIMIT_PER_SEC=100
```

## Testing Strategy
1. Unit tests for each endpoint
2. Integration tests for MCP server communication
3. End-to-end tests with Gemini CLI
4. Load testing for concurrent jobs
5. Security testing for input validation
