// Mock data for pentest automation platform

export const mockJobs = [
  {
    id: 'job-001',
    target: 'app.example.com',
    mode: 'deep',
    status: 'completed',
    startedAt: '2025-01-15T10:30:00Z',
    finishedAt: '2025-01-15T12:45:00Z',
    duration: '2h 15m',
    owner: 'admin',
    findings: { high: 2, medium: 5, low: 8, info: 12 },
    templateId: 'template-deep-001'
  },
  {
    id: 'job-002',
    target: 'api.testsite.org',
    mode: 'fast',
    status: 'running',
    startedAt: '2025-01-15T14:00:00Z',
    finishedAt: null,
    duration: '15m',
    owner: 'admin',
    findings: { high: 0, medium: 2, low: 3, info: 5 },
    templateId: 'template-fast-001'
  },
  {
    id: 'job-003',
    target: 'shop.example.net',
    mode: 'fast',
    status: 'failed',
    startedAt: '2025-01-14T08:20:00Z',
    finishedAt: '2025-01-14T08:35:00Z',
    duration: '15m',
    owner: 'operator1',
    findings: { high: 0, medium: 0, low: 0, info: 0 },
    templateId: 'template-fast-001'
  }
];

export const mockTemplates = [
  {
    id: 'template-fast-001',
    name: 'Fast Scan',
    mode: 'fast',
    description: 'Quick surface reconnaissance with minimal intrusion',
    tools: ['httpx', 'nmap', 'nuclei', 'dalfox'],
    estimatedDuration: '15-30 minutes',
    flags: {
      httpx: '-silent -status-code -title',
      nmap: '-F -sV',
      nuclei: '-severity high,critical',
      dalfox: '-silence'
    }
  },
  {
    id: 'template-deep-001',
    name: 'Deep Scan',
    mode: 'deep',
    description: 'Comprehensive and intensive testing with exploitation attempts',
    tools: ['httpx', 'nmap', 'nuclei', 'sqlmap', 'katana', 'nikto', 'dalfox'],
    estimatedDuration: '2-4 hours',
    flags: {
      httpx: '-tech-detect -cdn -csp',
      nmap: '-A -sV -sC',
      nuclei: '-severity high,critical,medium',
      sqlmap: '--batch --level=3',
      katana: '-depth 3',
      nikto: '-Tuning 123456789',
      dalfox: '-blind'
    }
  }
];

export const mockFindings = [
  {
    id: 'finding-001',
    jobId: 'job-001',
    title: 'SQL Injection in Login Form',
    severity: 'high',
    cvss: 8.2,
    endpoints: ['/api/auth/login'],
    description: 'SQL injection vulnerability detected in the username parameter of the login form. Allows authentication bypass and potential data extraction.',
    evidence: {
      request: "POST /api/auth/login HTTP/1.1\nHost: app.example.com\nContent-Type: application/json\n\n{\"username\": \"admin' OR '1'='1\", \"password\": \"test\"}",
      response: "HTTP/1.1 200 OK\n{\"success\": true, \"token\": \"eyJ...\", \"user\": {\"id\": 1, \"role\": \"admin\"}}",
      tool: 'sqlmap'
    },
    remediation: '1. Use parameterized queries/prepared statements\n2. Implement input validation and sanitization\n3. Apply principle of least privilege to database user\n4. Add Web Application Firewall (WAF) rules',
    references: ['CVE-2023-12345', 'OWASP A03:2021 - Injection'],
    status: 'open',
    detectedAt: '2025-01-15T11:20:00Z'
  },
  {
    id: 'finding-002',
    jobId: 'job-001',
    title: 'Cross-Site Scripting (XSS) in Search',
    severity: 'high',
    cvss: 7.1,
    endpoints: ['/search'],
    description: 'Reflected XSS vulnerability in search parameter allows execution of arbitrary JavaScript in victim\'s browser.',
    evidence: {
      request: "GET /search?q=<script>alert(document.cookie)</script> HTTP/1.1\nHost: app.example.com",
      response: "HTTP/1.1 200 OK\n<html><body><h1>Results for: <script>alert(document.cookie)</script></h1></body></html>",
      tool: 'dalfox'
    },
    remediation: '1. Implement output encoding/escaping\n2. Use Content Security Policy (CSP)\n3. Validate and sanitize all user inputs\n4. Use modern frameworks with built-in XSS protection',
    references: ['OWASP A07:2021 - XSS'],
    status: 'open',
    detectedAt: '2025-01-15T11:35:00Z'
  },
  {
    id: 'finding-003',
    jobId: 'job-001',
    title: 'Missing Security Headers',
    severity: 'medium',
    cvss: 4.3,
    endpoints: ['/*'],
    description: 'Multiple security headers are missing: X-Frame-Options, X-Content-Type-Options, Strict-Transport-Security',
    evidence: {
      request: "GET / HTTP/1.1\nHost: app.example.com",
      response: "HTTP/1.1 200 OK\nServer: nginx/1.18.0\nContent-Type: text/html\n\n[Response body...]",
      tool: 'httpx'
    },
    remediation: 'Add security headers in web server configuration:\n- X-Frame-Options: DENY\n- X-Content-Type-Options: nosniff\n- Strict-Transport-Security: max-age=31536000',
    references: ['OWASP Secure Headers Project'],
    status: 'open',
    detectedAt: '2025-01-15T10:45:00Z'
  }
];

export const mockPipeline = [
  { name: 'Recon', status: 'completed', duration: '5m 20s' },
  { name: 'Scanning', status: 'completed', duration: '12m 45s' },
  { name: 'Enumeration', status: 'completed', duration: '35m 10s' },
  { name: 'Exploitation', status: 'completed', duration: '48m 30s' },
  { name: 'Validation', status: 'completed', duration: '22m 15s' },
  { name: 'Report', status: 'completed', duration: '11m 25s' }
];

export const mockLogs = [
  { timestamp: '2025-01-15T10:30:15Z', tool: 'httpx', level: 'info', message: 'Starting HTTP discovery on app.example.com' },
  { timestamp: '2025-01-15T10:30:22Z', tool: 'httpx', level: 'success', message: 'Found 24 live endpoints' },
  { timestamp: '2025-01-15T10:32:10Z', tool: 'nmap', level: 'info', message: 'Scanning ports 1-1000' },
  { timestamp: '2025-01-15T10:35:45Z', tool: 'nmap', level: 'success', message: 'Open ports: 22, 80, 443, 3306' },
  { timestamp: '2025-01-15T10:40:00Z', tool: 'nuclei', level: 'info', message: 'Running templates: 3542 templates loaded' },
  { timestamp: '2025-01-15T11:20:33Z', tool: 'sqlmap', level: 'warning', message: 'Potential SQL injection detected in /api/auth/login' },
  { timestamp: '2025-01-15T11:35:12Z', tool: 'dalfox', level: 'warning', message: 'XSS vulnerability found in search parameter' }
];

export const mockStats = {
  runningJobs: 1,
  completedToday: 3,
  highSeverityOpen: 5,
  totalScansThisWeek: 12,
  averageDuration: '1h 45m',
  mostScannedTarget: 'app.example.com'
};

export const mockUsers = [
  { id: 1, username: 'admin', role: 'admin', email: 'admin@example.com' },
  { id: 2, username: 'operator1', role: 'operator', email: 'operator@example.com' }
];
