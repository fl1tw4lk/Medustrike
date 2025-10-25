from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import List, Optional
from datetime import timedelta

# Import models and database functions
from models import (
    UserCreate, UserLogin, User, TokenResponse, MessageResponse,
    JobCreate, Job, JobStatus,
    Finding, FindingUpdate,
    TemplateCreate, Template,
    Log, DashboardStats, SystemSettings
)
from auth import create_access_token, decode_token
from database import (
    create_user, get_user_by_username, authenticate_user,
    create_job, get_job, get_jobs, update_job_status, delete_job,
    create_finding, get_findings, get_finding, update_finding,
    create_template, get_templates, get_template, delete_template,
    get_logs, get_dashboard_stats, get_settings, update_settings,
    init_default_templates
)
from mcp_client import start_worker, stop_worker

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="PentestAuto API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Dependency to get current user from token
async def get_current_user(authorization: Optional[str] = Header(None)) -> User:
    """Get current user from JWT token"""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = authorization.replace("Bearer ", "")
    payload = decode_token(token)
    
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    username = payload.get("sub")
    if not username:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = await get_user_by_username(db, username)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(
        id=user.id,
        username=user.username,
        email=user.email,
        role=user.role,
        created_at=user.created_at
    )

# ===== AUTHENTICATION ENDPOINTS =====
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    """Register a new user"""
    # Check if user exists
    existing_user = await get_user_by_username(db, user_data.username)
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # Create user
    user = await create_user(db, user_data)
    
    # Create access token
    access_token = create_access_token(data={"sub": user.username})
    
    return TokenResponse(access_token=access_token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(user_data: UserLogin):
    """Login user"""
    user = await authenticate_user(db, user_data.username, user_data.password)
    if not user:
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    
    # Create access token
    access_token = create_access_token(data={"sub": user.username})
    
    user_response = User(
        id=user.id,
        username=user.username,
        email=user.email,
        role=user.role,
        created_at=user.created_at
    )
    
    return TokenResponse(access_token=access_token, user=user_response)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    """Get current user info"""
    return current_user

# ===== JOB ENDPOINTS =====
@api_router.post("/jobs", response_model=Job)
async def create_scan_job(job_data: JobCreate, current_user: User = Depends(get_current_user)):
    """Create a new scan job"""
    # Validate legal acceptance
    if not job_data.legal_accepted:
        raise HTTPException(status_code=400, detail="Legal attestation required")
    
    # Create job
    job = await create_job(db, job_data, current_user.id, current_user.username)
    logger.info(f"Job {job.id} created by {current_user.username} for target {job.target}")
    
    return job

@api_router.get("/jobs", response_model=List[Job])
async def list_jobs(
    status: Optional[str] = None,
    limit: int = 100,
    current_user: User = Depends(get_current_user)
):
    """Get all jobs"""
    jobs = await get_jobs(db, status=status, limit=limit)
    return jobs

@api_router.get("/jobs/{job_id}", response_model=Job)
async def get_job_detail(job_id: str, current_user: User = Depends(get_current_user)):
    """Get job details"""
    job = await get_job(db, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@api_router.delete("/jobs/{job_id}", response_model=MessageResponse)
async def delete_scan_job(job_id: str, current_user: User = Depends(get_current_user)):
    """Delete a job"""
    success = await delete_job(db, job_id)
    if not success:
        raise HTTPException(status_code=404, detail="Job not found")
    return MessageResponse(message="Job deleted successfully")

@api_router.post("/jobs/{job_id}/stop", response_model=Job)
async def stop_job(job_id: str, current_user: User = Depends(get_current_user)):
    """Stop a running job"""
    job = await update_job_status(db, job_id, JobStatus.cancelled)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@api_router.post("/jobs/{job_id}/pause", response_model=Job)
async def pause_job(job_id: str, current_user: User = Depends(get_current_user)):
    """Pause a running job"""
    job = await update_job_status(db, job_id, JobStatus.paused)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

# ===== LOG ENDPOINTS =====
@api_router.get("/jobs/{job_id}/logs", response_model=List[Log])
async def get_job_logs(
    job_id: str,
    tool: Optional[str] = None,
    limit: int = 1000,
    current_user: User = Depends(get_current_user)
):
    """Get logs for a job"""
    logs = await get_logs(db, job_id, tool=tool, limit=limit)
    return logs

# ===== REPORT & FINDING ENDPOINTS =====
@api_router.get("/reports/{job_id}", response_model=Job)
async def get_report(job_id: str, current_user: User = Depends(get_current_user)):
    """Get full report for a job"""
    job = await get_job(db, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@api_router.get("/reports/{job_id}/findings", response_model=List[Finding])
async def get_job_findings(job_id: str, current_user: User = Depends(get_current_user)):
    """Get all findings for a job"""
    findings = await get_findings(db, job_id)
    return findings

@api_router.get("/reports/{job_id}/findings/{finding_id}", response_model=Finding)
async def get_finding_detail(
    job_id: str,
    finding_id: str,
    current_user: User = Depends(get_current_user)
):
    """Get specific finding"""
    finding = await get_finding(db, finding_id)
    if not finding or finding.job_id != job_id:
        raise HTTPException(status_code=404, detail="Finding not found")
    return finding

@api_router.patch("/reports/{job_id}/findings/{finding_id}", response_model=Finding)
async def update_finding_status(
    job_id: str,
    finding_id: str,
    update_data: FindingUpdate,
    current_user: User = Depends(get_current_user)
):
    """Update finding status"""
    finding = await update_finding(db, finding_id, update_data)
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found")
    return finding

# ===== TEMPLATE ENDPOINTS =====
@api_router.get("/templates", response_model=List[Template])
async def list_templates(current_user: User = Depends(get_current_user)):
    """Get all templates"""
    templates = await get_templates(db)
    return templates

@api_router.get("/templates/{template_id}", response_model=Template)
async def get_template_detail(template_id: str, current_user: User = Depends(get_current_user)):
    """Get template details"""
    template = await get_template(db, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template

@api_router.post("/templates", response_model=Template)
async def create_new_template(
    template_data: TemplateCreate,
    current_user: User = Depends(get_current_user)
):
    """Create a new template"""
    template = await create_template(db, template_data)
    return template

@api_router.delete("/templates/{template_id}", response_model=MessageResponse)
async def delete_scan_template(template_id: str, current_user: User = Depends(get_current_user)):
    """Delete a template"""
    success = await delete_template(db, template_id)
    if not success:
        raise HTTPException(status_code=404, detail="Template not found")
    return MessageResponse(message="Template deleted successfully")

# ===== STATS ENDPOINTS =====
@api_router.get("/stats/dashboard", response_model=DashboardStats)
async def get_dashboard_statistics(current_user: User = Depends(get_current_user)):
    """Get dashboard statistics"""
    stats = await get_dashboard_stats(db)
    return stats

# ===== SETTINGS ENDPOINTS =====
@api_router.get("/settings", response_model=SystemSettings)
async def get_system_settings(current_user: User = Depends(get_current_user)):
    """Get system settings"""
    settings = await get_settings(db)
    return settings

@api_router.put("/settings", response_model=SystemSettings)
async def update_system_settings(
    settings_data: SystemSettings,
    current_user: User = Depends(get_current_user)
):
    """Update system settings"""
    settings = await update_settings(db, settings_data)
    return settings

# ===== HEALTH CHECK =====
@api_router.get("/")
async def root():
    return {"message": "PentestAuto API", "status": "running", "version": "1.0.0"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    """Initialize application on startup"""
    logger.info("Starting PentestAuto API...")
    
    # Initialize default templates
    await init_default_templates(db)
    logger.info("Default templates initialized")
    
    # Start job worker
    await start_worker(db)
    logger.info("Job worker started")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    logger.info("Shutting down PentestAuto API...")
    
    # Stop job worker
    await stop_worker()
    logger.info("Job worker stopped")
    
    # Close database connection
    client.close()
    logger.info("Database connection closed")