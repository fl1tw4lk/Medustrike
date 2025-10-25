# MCP Server Setup Guide

## Overview
Aplikasi ini menggunakan MCP (Model Context Protocol) server dari repository https://github.com/cyproxio/mcp-for-security/ untuk menjalankan security tools, dan Gemini AI sebagai orchestrator agent.

## Architecture

```
Frontend (React) -> Backend API (FastAPI) -> Job Worker -> Gemini AI Agent
                                                              |
                                                              v
                                                         MCP Client
                                                              |
                                                              v
                                                         MCP Server
                                                              |
                                                              v
                                                    Security Tools
                                                    (nmap, nuclei, sqlmap, etc)
```

## Setup MCP Server

### 1. Clone MCP Repository
```bash
cd /app
git clone https://github.com/cyproxio/mcp-for-security/ mcp-server
cd mcp-server
```

### 2. Install MCP Dependencies
```bash
# Install required dependencies
pip install -r requirements.txt

# Or manually install if requirements.txt not present:
pip install anthropic fastmcp
```

### 3. Install Security Tools
Install the security tools yang akan digunakan:

```bash
# Update system
apt-get update

# Install nmap
apt-get install -y nmap

# Install httpx
go install -v github.com/projectdiscovery/httpx/cmd/httpx@latest

# Install nuclei
go install -v github.com/projectdiscovery/nuclei/v2/cmd/nuclei@latest

# Install dalfox
go install github.com/hahwul/dalfox/v2@latest

# Install sqlmap
apt-get install -y sqlmap

# Install nikto
apt-get install -y nikto

# Install katana
go install github.com/projectdiscovery/katana/cmd/katana@latest

# Add tools to PATH
export PATH=$PATH:/root/go/bin
```

### 4. Configure MCP Server
Create configuration file untuk MCP server jika diperlukan. Check repository documentation.

### 5. Start MCP Server
```bash
# Start MCP server (sesuaikan dengan cara start dari repository)
cd /app/mcp-server
python mcp_server.py

# Or if it uses different command:
mcp-server start
```

## Configure Gemini AI

### 1. Get Gemini API Key
1. Go to https://makersuite.google.com/app/apikey
2. Create new API key
3. Copy the key

### 2. Add to Backend .env
```bash
# Edit /app/backend/.env
echo "GOOGLE_API_KEY=your-gemini-api-key-here" >> /app/backend/.env
```

### 3. Configure MCP Client for Gemini
The MCP client in `/app/backend/mcp_client.py` is already configured to:
- Use Gemini AI for orchestration
- Call MCP server tools
- Parse results and create findings

## Environment Variables

Add these to `/app/backend/.env`:

```bash
# JWT Authentication
JWT_SECRET=your-secret-key-change-this-in-production
JWT_ALGORITHM=HS256
JWT_EXPIRATION_HOURS=24

# Gemini API
GOOGLE_API_KEY=your-gemini-api-key-here

# MCP Server
MCP_SERVER_URL=http://localhost:8080
MCP_SERVER_API_KEY=optional-if-required

# System Configuration
MAX_CONCURRENT_JOBS=5
DEFAULT_TIMEOUT_HOURS=4
RATE_LIMIT_PER_SEC=100
```

## Testing the Integration

### 1. Test MCP Server
```bash
# Check if MCP server is running
curl http://localhost:8080/health

# Test a tool execution (adjust based on MCP server API)
curl -X POST http://localhost:8080/execute \
  -H "Content-Type: application/json" \
  -d '{"tool": "nmap", "target": "scanme.nmap.org", "flags": "-F"}'
```

### 2. Test Gemini Integration
```python
# Test script
import google.generativeai as genai
import os

genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))
model = genai.GenerativeModel('gemini-pro')
response = model.generate_content("Hello Gemini!")
print(response.text)
```

### 3. Test Full Pipeline
1. Login to application
2. Create a new scan job
3. Monitor job execution in real-time
4. Check logs to see tool executions
5. View generated report with findings

## Current Implementation Status

### ✅ Implemented
- Complete backend API with authentication
- Job management system
- Database models for jobs, findings, logs
- Job worker with async execution
- Gemini AI agent integration
- MCP client interface
- Mock tool execution for testing

### 🔄 To Be Implemented (Production)
- Actual MCP server integration (currently mock)
- Real tool execution via MCP server
- Advanced finding validation with Gemini
- Report generation (PDF/HTML/JSON export)
- Webhook notifications
- Allowlist/denylist validation
- Rate limiting enforcement
- Audit logging

## Troubleshooting

### MCP Server Not Starting
- Check if all dependencies installed
- Verify port 8080 is available
- Check MCP server logs

### Gemini API Errors
- Verify API key is correct
- Check API quota and limits
- Ensure network connectivity

### Tool Execution Failures
- Verify tools are installed and in PATH
- Check tool permissions
- Test tools manually first

### Backend Errors
- Check backend logs: `tail -f /var/log/supervisor/backend.*.log`
- Verify MongoDB is running
- Check environment variables

## Production Deployment

### Security Considerations
1. **API Keys**: Store in secure environment variables or secrets manager
2. **Tool Sandboxing**: Run tools in isolated containers
3. **Input Validation**: Validate all targets against allowlist
4. **Rate Limiting**: Implement aggressive rate limiting
5. **Audit Logging**: Log all security-sensitive operations
6. **Access Control**: Enforce strict RBAC
7. **Legal Compliance**: Require and verify authorization documentation

### Scaling
1. **Worker Pool**: Run multiple job workers for parallel execution
2. **Queue System**: Use RabbitMQ/Redis for job queue
3. **Load Balancing**: Distribute API requests across servers
4. **Caching**: Cache template and settings data
5. **Database**: Use MongoDB replica set for HA

## Additional Resources

- MCP for Security Repo: https://github.com/cyproxio/mcp-for-security/
- Gemini API Docs: https://ai.google.dev/docs
- Security Tools Documentation:
  - Nmap: https://nmap.org/docs.html
  - Nuclei: https://nuclei.projectdiscovery.io/
  - SQLMap: https://sqlmap.org/
  - Httpx: https://github.com/projectdiscovery/httpx

## Support

For issues or questions:
1. Check logs in `/var/log/supervisor/`
2. Review contracts.md for API documentation
3. Test individual components separately
4. Contact development team

---

**Note**: Current implementation uses mock mode for development/demo. For production use with real security tools, complete the MCP server integration steps above.
