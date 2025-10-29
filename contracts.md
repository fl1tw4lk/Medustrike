# API Contracts & Integration Protocol

## Overview
Dokumen ini menjelaskan kontrak API antara Frontend dan Backend, serta protokol integrasi dengan Gemini MCP Orchestrator untuk automated penetration testing.

## Backend Architecture

### MCP Servers (Docker Containers)
Setiap security tool berjalan sebagai MCP server terpisah:
- **httpx-mcp**: HTTP probing dan discovery
- **katana-mcp**: Web crawling
- **nuclei-mcp**: Vulnerability scanning
- **nmap-mcp**: Port scanning
- **sqlmap-mcp**: SQL injection testing
- **nikto-mcp**: Web server scanning

### Gemini Orchestrator
Backend Python menggunakan `gemini_orchestrator.py` sebagai MCP client yang:
1. Menerima request scan dari frontend
2. Generate prompt template berdasarkan mode (fast/deep)
3. Mengirim prompt ke Gemini API dengan konfigurasi MCP tools
4. Gemini akan mengorkestrasikan MCP servers untuk melakukan pentest
5. Results disimpan ke MongoDB dalam format JSON

## API Endpoints

### 1. Configuration Endpoints

#### POST /api/config/api-key
**Purpose**: Configure Gemini API key untuk MCP orchestration

**Request Body**:
```json
{
  "gemini_api_key": "AIzaSy..."
}
```

**Response**:
```json
{
  "message": "Gemini API key configured successfully",
  "status": "success"
}
```

---

### 2. Scan Management Endpoints

#### POST /api/scan/create
**Purpose**: Create dan start new penetration testing scan

**Request Body**:
```json
{
  "target": "example.com",
  "mode": "fast",  // or "deep"
  "template_id": "template-fast-001",
  "legal_accepted": true,
  "custom_flags": "--threads 10",  // optional
  "exclude_paths": "/admin,/logout",  // optional
  "max_duration": 4  // optional, in hours
}
```

**Response**:
```json
{
  "job_id": "job-abc123",
  "target": "example.com",
  "mode": "fast",
  "status": "queued",
  "message": "Scan job created successfully"
}
```

**Backend Process**:
1. Validate input (target, legal_accepted)
2. Create job entry in MongoDB
3. Generate prompt template based on mode
4. Call `orchestrator.start_scan()` in background task
5. Gemini orchestrates MCP tools execution
6. Results streamed back and saved to MongoDB

---

#### GET /api/scan/{job_id}
**Purpose**: Get scan status and details

**Response**:
```json
{
  "job_id": "job-abc123",
  "target": "example.com",
  "mode": "fast",
  "status": "running",  // queued, running, completed, failed
  "started_at": "2025-01-15T10:30:00Z",
  "finished_at": null,
  "owner": "admin",
  "template_id": "template-fast-001",
  "findings": {
    "high": 2,
    "medium": 5,
    "low": 8,
    "info": 12
  },
  "created_at": "2025-01-15T10:30:00Z"
}
```

---

#### GET /api/scan/{job_id}/logs
**Purpose**: Get real-time scan logs

**Response**:
```json
{
  "job_id": "job-abc123",
  "logs": [
    {
      "timestamp": "2025-01-15T10:30:15Z",
      "tool": "httpx",
      "level": "info",
      "message": "Starting HTTP discovery on example.com"
    },
    {
      "timestamp": "2025-01-15T10:30:22Z",
      "tool": "httpx",
      "level": "success",
      "message": "Found 24 live endpoints"
    }
  ]
}
```

---

#### GET /api/scan/{job_id}/findings
**Purpose**: Get scan findings/vulnerabilities

**Response**:
```json
{
  "job_id": "job-abc123",
  "findings": [
    {
      "finding_id": "finding-001",
      "job_id": "job-abc123",
      "title": "SQL Injection in Login Form",
      "severity": "high",
      "cvss": 8.2,
      "cve": "CVE-2023-12345",
      "endpoints": ["/api/auth/login"],
      "description": "SQL injection vulnerability detected...",
      "evidence": {
        "request": "POST /api/auth/login HTTP/1.1...",
        "response": "HTTP/1.1 200 OK...",
        "tool": "sqlmap"
      },
      "tool": "sqlmap",
      "remediation": "1. Use parameterized queries...",
      "references": ["CVE-2023-12345", "OWASP A03:2021"],
      "status": "open",
      "detected_at": "2025-01-15T11:20:00Z"
    }
  ],
  "total": 1
}
```

---

#### GET /api/jobs
**Purpose**: Get all scan jobs (history)

**Response**:
```json
{
  "jobs": [
    {
      "job_id": "job-abc123",
      "target": "example.com",
      "mode": "deep",
      "status": "completed",
      "started_at": "2025-01-15T10:30:00Z",
      "finished_at": "2025-01-15T12:45:00Z",
      "owner": "admin",
      "findings": {"high": 2, "medium": 5, "low": 8, "info": 12}
    }
  ],
  "total": 1
}
```

---

#### DELETE /api/scan/{job_id}
**Purpose**: Delete scan job and its findings

**Response**:
```json
{
  "message": "Job deleted successfully",
  "job_id": "job-abc123"
}
```

---

### 3. Health Check Endpoints

#### GET /api/health/mcp-servers
**Purpose**: Check MCP servers status

**Response**:
```json
{
  "status": "operational",
  "servers": {
    "httpx": "running",
    "katana": "running",
    "nuclei": "running",
    "nmap": "running",
    "sqlmap": "running",
    "nikto": "running"
  }
}
```

---

## Frontend Integration

### Mock Data (mock.js)
File `mock.js` berisi data placeholder yang akan diganti dengan actual API calls:

**Data yang di-mock**:
- `mockJobs`: Sample job history → Replace dengan `GET /api/jobs`
- `mockFindings`: Sample vulnerabilities → Replace dengan `GET /api/scan/{job_id}/findings`
- `mockLogs`: Sample scan logs → Replace dengan `GET /api/scan/{job_id}/logs`
- `mockTemplates`: Scan templates (tetap di frontend, tidak perlu API)
- `mockStats`: Dashboard stats → Calculate dari `GET /api/jobs`

### Pages yang Perlu Update

#### 1. **Dashboard.jsx**
- Replace `mockJobs` dengan API call `GET /api/jobs`
- Calculate stats dari jobs data
- Update real-time dengan polling or WebSocket

#### 2. **CreateScan.jsx** ✅ (Already Updated)
- Form submit → `POST /api/scan/create`
- Navigate to `/job/{job_id}` setelah success

#### 3. **JobMonitor.jsx**
- Fetch job details → `GET /api/scan/{job_id}`
- Fetch logs → `GET /api/scan/{job_id}/logs` (polling setiap 3 detik)
- Replace `mockPipeline` dengan actual pipeline dari logs

#### 4. **ReportViewer.jsx**
- Fetch findings → `GET /api/scan/{job_id}/findings`
- Fetch job details → `GET /api/scan/{job_id}`
- Display findings dalam Burp Suite style

#### 5. **History.jsx**
- Fetch all jobs → `GET /api/jobs`
- Filter dan search pada frontend
- Delete job → `DELETE /api/scan/{job_id}`

#### 6. **ApiSettings.jsx** ✅ (Already Created)
- Configure API key → `POST /api/config/api-key`

---

## Gemini Prompt Templates

### Fast Scan Template
```
Target: {domain}
Mode: FAST SCAN (15-30 menit)
Tools: httpx, nmap (quick), nuclei (high/critical only)

Steps:
1. HTTP Probing (httpx)
2. Quick Port Scan (nmap -F)
3. Vulnerability Scan (nuclei -severity high,critical)

Output: JSON with findings, logs, summary
```

### Deep Scan Template
```
Target: {domain}
Mode: DEEP SCAN (2-4 jam)
Tools: httpx, katana, nmap, nuclei, sqlmap, nikto

Steps:
1. Reconnaissance (httpx)
2. Web Crawling (katana -depth 3)
3. Port Scan (nmap -A)
4. Vulnerability Scan (nuclei -severity high,medium,critical)
5. SQL Injection (sqlmap --level=3)
6. Web Server Scan (nikto)

Output: JSON with findings, CVE details, logs, summary
```

---

## MongoDB Collections

### 1. jobs
```json
{
  "job_id": "job-abc123",
  "target": "example.com",
  "mode": "fast",
  "status": "running",
  "started_at": "2025-01-15T10:30:00Z",
  "finished_at": null,
  "owner": "admin",
  "template_id": "template-fast-001",
  "findings": {"high": 0, "medium": 0, "low": 0, "info": 0},
  "created_at": "2025-01-15T10:30:00Z",
  "updated_at": "2025-01-15T10:35:00Z"
}
```

### 2. findings
```json
{
  "finding_id": "finding-001",
  "job_id": "job-abc123",
  "title": "SQL Injection",
  "severity": "high",
  "cvss": 8.2,
  "cve": "CVE-2023-12345",
  "endpoints": ["/api/auth/login"],
  "description": "...",
  "evidence": {...},
  "tool": "sqlmap",
  "remediation": "...",
  "status": "open",
  "detected_at": "2025-01-15T11:20:00Z"
}
```

### 3. scan_logs
```json
{
  "job_id": "job-abc123",
  "logs": [
    {
      "timestamp": "2025-01-15T10:30:15Z",
      "tool": "httpx",
      "level": "info",
      "message": "Starting HTTP discovery"
    }
  ]
}
```

---

## Implementation Roadmap

### Phase 1: Backend Setup ✅
- [x] Clone MCP servers repository
- [x] Create Gemini orchestrator
- [x] Implement API endpoints
- [x] MongoDB integration

### Phase 2: Frontend Integration (Current)
- [x] Create ApiSettings page
- [x] Update CreateScan with API
- [ ] Update Dashboard with API
- [ ] Update JobMonitor with API
- [ ] Update ReportViewer with API
- [ ] Update History with API

### Phase 3: MCP Servers Deployment
- [ ] Build Docker images for MCP servers
- [ ] Configure docker-compose
- [ ] Test MCP server connectivity
- [ ] Integrate with Gemini API

### Phase 4: Testing & Refinement
- [ ] End-to-end testing
- [ ] Error handling
- [ ] Performance optimization
- [ ] UI/UX polish

---

## Notes

1. **API Key Storage**: Gemini API key disimpan di backend memory (orchestrator instance). Tidak persistent di database untuk security.

2. **Real-time Updates**: Job monitoring menggunakan polling (GET /api/scan/{job_id}/logs setiap 3 detik). Bisa upgrade ke WebSocket untuk lebih efficient.

3. **MCP Integration**: Gemini API dengan MCP tools configuration akan handle orchestration. Backend hanya perlu kirim prompt yang tepat.

4. **Error Handling**: Semua API calls harus handle error dengan proper toast notifications.

5. **Legal Compliance**: `legal_accepted` adalah mandatory field untuk semua scan creation.
