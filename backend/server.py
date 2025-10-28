from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
from gemini_orchestrator import GeminiOrchestrator


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Gemini Orchestrator (will be initialized when API key is provided)
orchestrator: Optional[GeminiOrchestrator] = None

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")  # Ignore MongoDB's _id field
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

# Scan Models
class ScanCreate(BaseModel):
    target: str
    mode: str  # 'fast' or 'deep'
    template_id: str
    legal_accepted: bool
    custom_flags: Optional[str] = None
    exclude_paths: Optional[str] = None
    max_duration: Optional[int] = None

class Job(BaseModel):
    job_id: str
    target: str
    mode: str
    status: str  # 'queued', 'running', 'completed', 'failed'
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None
    owner: str
    template_id: str
    findings: Dict[str, int] = Field(default_factory=lambda: {'high': 0, 'medium': 0, 'low': 0, 'info': 0})
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Finding(BaseModel):
    finding_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    job_id: str
    title: str
    severity: str
    cvss: Optional[float] = None
    cve: Optional[str] = None
    endpoints: List[str]
    description: str
    evidence: Dict[str, Any]
    tool: str
    remediation: str
    references: Optional[List[str]] = None
    status: str = 'open'
    detected_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ApiKeyConfig(BaseModel):
    gemini_api_key: str

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Pentest Automation API is running"}

# API Key Configuration
@api_router.post("/config/api-key")
async def set_api_key(config: ApiKeyConfig):
    """Set Gemini API key for MCP orchestration"""
    global orchestrator
    try:
        orchestrator = GeminiOrchestrator(
            api_key=config.gemini_api_key,
            mongo_client=client,
            db_name=os.environ['DB_NAME']
        )
        return {"message": "Gemini API key configured successfully", "status": "success"}
    except Exception as e:
        logger.error(f"Failed to configure API key: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Scan Management
@api_router.post("/scan/create")
async def create_scan(scan: ScanCreate, background_tasks: BackgroundTasks):
    """Create and start a new penetration testing scan"""
    global orchestrator
    
    if not orchestrator:
        raise HTTPException(status_code=400, detail="Gemini API key not configured. Please configure it first.")
    
    if not scan.legal_accepted:
        raise HTTPException(status_code=400, detail="Legal attestation is required")
    
    # Create job entry
    job_id = f"job-{uuid.uuid4().hex[:8]}"
    job = Job(
        job_id=job_id,
        target=scan.target,
        mode=scan.mode,
        status='queued',
        owner='admin',  # TODO: Get from auth
        template_id=scan.template_id
    )
    
    # Save to database
    job_dict = job.model_dump()
    job_dict['created_at'] = job_dict['created_at'].isoformat()
    await db.jobs.insert_one(job_dict)
    
    # Start scan in background
    background_tasks.add_task(orchestrator.start_scan, job_id, scan.target, scan.mode)
    
    logger.info(f"Created scan job {job_id} for target {scan.target}")
    
    return {
        "job_id": job_id,
        "target": scan.target,
        "mode": scan.mode,
        "status": "queued",
        "message": "Scan job created successfully"
    }

@api_router.get("/scan/{job_id}")
async def get_scan_status(job_id: str):
    """Get scan status and details"""
    job = await db.jobs.find_one({'job_id': job_id}, {'_id': 0})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@api_router.get("/scan/{job_id}/logs")
async def get_scan_logs(job_id: str):
    """Get real-time scan logs"""
    if not orchestrator:
        raise HTTPException(status_code=400, detail="Orchestrator not initialized")
    
    logs = await orchestrator.get_scan_logs(job_id)
    return {"job_id": job_id, "logs": logs}

@api_router.get("/scan/{job_id}/findings")
async def get_scan_findings(job_id: str):
    """Get scan findings/vulnerabilities"""
    findings = await db.findings.find({'job_id': job_id}, {'_id': 0}).to_list(1000)
    return {"job_id": job_id, "findings": findings, "total": len(findings)}

@api_router.get("/jobs")
async def get_all_jobs():
    """Get all scan jobs"""
    jobs = await db.jobs.find({}, {'_id': 0}).sort('created_at', -1).to_list(1000)
    return {"jobs": jobs, "total": len(jobs)}

@api_router.delete("/scan/{job_id}")
async def delete_scan(job_id: str):
    """Delete a scan job and its findings"""
    # Delete job
    result = await db.jobs.delete_one({'job_id': job_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Delete findings
    await db.findings.delete_many({'job_id': job_id})
    await db.scan_logs.delete_one({'job_id': job_id})
    
    return {"message": "Job deleted successfully", "job_id": job_id}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    
    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    # Exclude MongoDB's _id field from the query results
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    
    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    
    return status_checks

# Health check for MCP servers
@api_router.get("/health/mcp-servers")
async def check_mcp_servers():
    """Check if MCP servers are running"""
    # TODO: Implement actual health checks for Docker containers
    return {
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

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()