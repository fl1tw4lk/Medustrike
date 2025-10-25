import asyncio
import json
import os
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorDatabase

try:
    import google.generativeai as genai
except ImportError:
    genai = None

from models import Job, JobStatus, FindingCreate, LogCreate, Evidence, Severity, LogLevel, Template
from database import (
    get_job, update_job_status, create_finding, create_log,
    get_template
)

logger = logging.getLogger(__name__)

# Configure Gemini
if genai:
    GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
    if GOOGLE_API_KEY:
        genai.configure(api_key=GOOGLE_API_KEY)

class MCPClient:
    """Client for interacting with MCP Security Server"""
    
    def __init__(self, mcp_server_url: str = None):
        self.mcp_server_url = mcp_server_url or os.getenv("MCP_SERVER_URL", "http://localhost:8080")
        self.logger = logging.getLogger(self.__class__.__name__)
    
    async def execute_tool(self, tool_name: str, target: str, flags: str = "") -> Dict[str, Any]:
        """Execute a security tool via MCP server"""
        # This is a mock implementation
        # In production, this would call the actual MCP server
        self.logger.info(f"Executing {tool_name} on {target} with flags: {flags}")
        
        # Simulate tool execution
        await asyncio.sleep(2)  # Simulate processing time
        
        # Return mock results based on tool
        if tool_name == "nmap":
            return {
                "tool": "nmap",
                "output": f"Starting Nmap scan on {target}\nPorts: 22, 80, 443 open",
                "findings": []
            }
        elif tool_name == "httpx":
            return {
                "tool": "httpx",
                "output": f"Discovering endpoints on {target}\nFound: /, /api, /admin",
                "findings": []
            }
        elif tool_name == "nuclei":
            return {
                "tool": "nuclei",
                "output": f"Running nuclei templates on {target}",
                "findings": []
            }
        elif tool_name == "sqlmap":
            return {
                "tool": "sqlmap",
                "output": f"Testing for SQL injection on {target}",
                "findings": [
                    {
                        "title": "SQL Injection in Login Form",
                        "severity": "high",
                        "cvss": 8.2,
                        "endpoint": "/api/auth/login",
                        "description": "SQL injection vulnerability detected in username parameter"
                    }
                ]
            }
        elif tool_name == "dalfox":
            return {
                "tool": "dalfox",
                "output": f"Testing for XSS on {target}",
                "findings": [
                    {
                        "title": "Cross-Site Scripting (XSS) in Search",
                        "severity": "high",
                        "cvss": 7.1,
                        "endpoint": "/search",
                        "description": "Reflected XSS vulnerability in search parameter"
                    }
                ]
            }
        else:
            return {
                "tool": tool_name,
                "output": f"Executed {tool_name} on {target}",
                "findings": []
            }

class GeminiAgent:
    """Gemini AI Agent for orchestrating security testing"""
    
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.mcp_client = MCPClient()
        self.logger = logging.getLogger(self.__class__.__name__)
        
        # Check if Gemini is configured
        if not genai or not os.getenv("GOOGLE_API_KEY"):
            self.logger.warning("Gemini API not configured. Using mock mode.")
            self.model = None
        else:
            try:
                self.model = genai.GenerativeModel('gemini-pro')
            except Exception as e:
                self.logger.error(f"Failed to initialize Gemini: {e}")
                self.model = None
    
    async def analyze_target(self, target: str, mode: str, template: Template) -> str:
        """Use Gemini to analyze target and plan attack strategy"""
        prompt = f"""
You are a professional penetration tester. Analyze this target and create a security testing strategy.

Target: {target}
Mode: {mode}
Template: {template.name}
Tools available: {', '.join(template.tools)}

Provide a brief analysis of:
1. Target type (web application, API, network)
2. Recommended tool execution order
3. Key areas to focus on
4. Estimated risk level

Keep response concise and technical.
"""
        
        if self.model:
            try:
                response = self.model.generate_content(prompt)
                return response.text
            except Exception as e:
                self.logger.error(f"Gemini analysis failed: {e}")
                return f"Mock analysis for {target} in {mode} mode."
        else:
            return f"Mock analysis for {target} in {mode} mode. Will execute: {', '.join(template.tools)}"
    
    async def parse_finding(self, tool_output: Dict[str, Any], target: str) -> Optional[FindingCreate]:
        """Parse tool output and create structured finding"""
        if not tool_output.get("findings"):
            return None
        
        finding_data = tool_output["findings"][0]  # Take first finding
        
        # Generate remediation using Gemini or use default
        remediation = self._get_default_remediation(finding_data.get("title", ""))
        
        return FindingCreate(
            job_id="",  # Will be set by caller
            title=finding_data.get("title", "Unknown Vulnerability"),
            severity=Severity(finding_data.get("severity", "medium")),
            cvss=finding_data.get("cvss", 5.0),
            endpoints=[finding_data.get("endpoint", target)],
            description=finding_data.get("description", "Vulnerability detected"),
            evidence=Evidence(
                request=f"GET {finding_data.get('endpoint', '/')} HTTP/1.1\nHost: {target}",
                response="HTTP/1.1 200 OK\nVulnerable response",
                tool=tool_output.get("tool", "unknown"),
                raw_output=tool_output.get("output", "")
            ),
            remediation=remediation,
            references=["OWASP Top 10", "CWE"]
        )
    
    def _get_default_remediation(self, title: str) -> str:
        """Get default remediation based on vulnerability type"""
        if "SQL Injection" in title:
            return """1. Use parameterized queries/prepared statements
2. Implement input validation and sanitization
3. Apply principle of least privilege to database user
4. Add Web Application Firewall (WAF) rules"""
        elif "XSS" in title:
            return """1. Implement output encoding/escaping
2. Use Content Security Policy (CSP)
3. Validate and sanitize all user inputs
4. Use modern frameworks with built-in XSS protection"""
        elif "Missing" in title and "Header" in title:
            return """Add security headers in web server configuration:
- X-Frame-Options: DENY
- X-Content-Type-Options: nosniff
- Strict-Transport-Security: max-age=31536000"""
        else:
            return "1. Review and patch the vulnerability\n2. Implement proper security controls\n3. Conduct regular security assessments"

class JobWorker:
    """Worker for processing scan jobs"""
    
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.agent = GeminiAgent(db)
        self.running = False
        self.logger = logging.getLogger(self.__class__.__name__)
    
    async def start(self):
        """Start the job worker"""
        self.running = True
        self.logger.info("Job worker started")
        
        while self.running:
            try:
                # Process queued jobs
                await self._process_queued_jobs()
                await asyncio.sleep(5)  # Check every 5 seconds
            except Exception as e:
                self.logger.error(f"Worker error: {e}")
                await asyncio.sleep(10)
    
    async def stop(self):
        """Stop the job worker"""
        self.running = False
        self.logger.info("Job worker stopped")
    
    async def _process_queued_jobs(self):
        """Process all queued jobs"""
        # Get queued jobs
        jobs_cursor = self.db.jobs.find({"status": JobStatus.queued}).sort("created_at", 1).limit(5)
        jobs = await jobs_cursor.to_list(5)
        
        for job_data in jobs:
            job = Job(**job_data)
            asyncio.create_task(self._execute_job(job))
    
    async def _execute_job(self, job: Job):
        """Execute a single scan job"""
        self.logger.info(f"Starting job {job.id} for target {job.target}")
        
        try:
            # Update status to running
            await update_job_status(
                self.db,
                job.id,
                JobStatus.running,
                started_at=datetime.utcnow()
            )
            
            # Get template
            template = await get_template(self.db, job.template_id)
            if not template:
                raise Exception("Template not found")
            
            # Log start
            await create_log(self.db, LogCreate(
                job_id=job.id,
                tool="system",
                level=LogLevel.info,
                message=f"Starting {job.mode} scan on {job.target}"
            ))
            
            # Analyze target with Gemini
            analysis = await self.agent.analyze_target(job.target, job.mode, template)
            await create_log(self.db, LogCreate(
                job_id=job.id,
                tool="gemini",
                level=LogLevel.info,
                message=f"Target analysis: {analysis[:200]}..."
            ))
            
            # Execute pipeline
            pipeline_steps = [
                {"step": "Recon", "tools": ["httpx"]},
                {"step": "Scanning", "tools": ["nmap", "nuclei"]},
                {"step": "Enumeration", "tools": ["katana"] if job.mode == "deep" else []},
                {"step": "Exploitation", "tools": ["sqlmap", "dalfox"]},
                {"step": "Validation", "tools": ["nikto"] if job.mode == "deep" else []},
                {"step": "Report", "tools": []}
            ]
            
            for step in pipeline_steps:
                step_start = datetime.utcnow()
                
                # Update pipeline status
                await self.db.jobs.update_one(
                    {"id": job.id},
                    {"$push": {"pipeline_status": {
                        "step": step["step"],
                        "status": "running",
                        "duration": None
                    }}}
                )
                
                # Execute tools for this step
                for tool in step["tools"]:
                    if tool in template.tools:
                        await self._execute_tool(job, template, tool)
                
                # Calculate duration
                duration = datetime.utcnow() - step_start
                duration_str = f"{int(duration.total_seconds() // 60)}m {int(duration.total_seconds() % 60)}s"
                
                # Update step as completed
                await self.db.jobs.update_one(
                    {"id": job.id, "pipeline_status.step": step["step"]},
                    {"$set": {
                        "pipeline_status.$.status": "completed",
                        "pipeline_status.$.duration": duration_str
                    }}
                )
            
            # Calculate total duration
            job = await get_job(self.db, job.id)
            if job and job.started_at:
                total_duration = datetime.utcnow() - job.started_at
                duration_str = f"{int(total_duration.total_seconds() // 3600)}h {int((total_duration.total_seconds() % 3600) // 60)}m"
            else:
                duration_str = "0h 0m"
            
            # Mark job as completed
            await update_job_status(
                self.db,
                job.id,
                JobStatus.completed,
                finished_at=datetime.utcnow(),
                duration=duration_str
            )
            
            await create_log(self.db, LogCreate(
                job_id=job.id,
                tool="system",
                level=LogLevel.success,
                message=f"Scan completed successfully. Duration: {duration_str}"
            ))
            
            self.logger.info(f"Job {job.id} completed successfully")
            
        except Exception as e:
            self.logger.error(f"Job {job.id} failed: {e}")
            
            # Mark job as failed
            await update_job_status(
                self.db,
                job.id,
                JobStatus.failed,
                finished_at=datetime.utcnow()
            )
            
            await create_log(self.db, LogCreate(
                job_id=job.id,
                tool="system",
                level=LogLevel.error,
                message=f"Scan failed: {str(e)}"
            ))
    
    async def _execute_tool(self, job: Job, template: Template, tool_name: str):
        """Execute a single security tool"""
        try:
            # Log tool start
            await create_log(self.db, LogCreate(
                job_id=job.id,
                tool=tool_name,
                level=LogLevel.info,
                message=f"Starting {tool_name} scan"
            ))
            
            # Get flags from template
            flags = template.flags.get(tool_name, "")
            
            # Execute tool via MCP
            result = await self.agent.mcp_client.execute_tool(tool_name, job.target, flags)
            
            # Log output
            await create_log(self.db, LogCreate(
                job_id=job.id,
                tool=tool_name,
                level=LogLevel.info,
                message=result.get("output", "Tool executed")[:500]
            ))
            
            # Parse and store findings
            if result.get("findings"):
                finding_data = await self.agent.parse_finding(result, job.target)
                if finding_data:
                    finding_data.job_id = job.id
                    finding = await create_finding(self.db, finding_data)
                    
                    await create_log(self.db, LogCreate(
                        job_id=job.id,
                        tool=tool_name,
                        level=LogLevel.warning,
                        message=f"Found: {finding.title} (Severity: {finding.severity})"
                    ))
            
            # Log tool completion
            await create_log(self.db, LogCreate(
                job_id=job.id,
                tool=tool_name,
                level=LogLevel.success,
                message=f"{tool_name} scan completed"
            ))
            
        except Exception as e:
            self.logger.error(f"Tool {tool_name} failed for job {job.id}: {e}")
            await create_log(self.db, LogCreate(
                job_id=job.id,
                tool=tool_name,
                level=LogLevel.error,
                message=f"{tool_name} failed: {str(e)}"
            ))

# Global worker instance
_worker_instance = None

async def start_worker(db: AsyncIOMotorDatabase):
    """Start the global job worker"""
    global _worker_instance
    if _worker_instance is None:
        _worker_instance = JobWorker(db)
        asyncio.create_task(_worker_instance.start())

async def stop_worker():
    """Stop the global job worker"""
    global _worker_instance
    if _worker_instance:
        await _worker_instance.stop()
        _worker_instance = None
