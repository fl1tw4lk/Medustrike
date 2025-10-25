import uuid
from datetime import datetime, timedelta
from typing import List, Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
from models import (
    User, UserCreate, UserInDB, UserRole,
    Job, JobCreate, JobStatus,
    Finding, FindingCreate, FindingUpdate,
    Template, TemplateCreate,
    Log, LogCreate,
    DashboardStats, SystemSettings
)
from auth import get_password_hash, verify_password

# User CRUD
async def create_user(db: AsyncIOMotorDatabase, user_data: UserCreate) -> User:
    """Create a new user"""
    user_dict = {
        "id": str(uuid.uuid4()),
        "username": user_data.username,
        "email": user_data.email,
        "password_hash": get_password_hash(user_data.password),
        "role": UserRole.operator,
        "created_at": datetime.utcnow()
    }
    await db.users.insert_one(user_dict)
    return User(**{k: v for k, v in user_dict.items() if k != "password_hash"})

async def get_user_by_username(db: AsyncIOMotorDatabase, username: str) -> Optional[UserInDB]:
    """Get user by username"""
    user = await db.users.find_one({"username": username})
    if user:
        return UserInDB(**user)
    return None

async def authenticate_user(db: AsyncIOMotorDatabase, username: str, password: str) -> Optional[UserInDB]:
    """Authenticate user"""
    user = await get_user_by_username(db, username)
    if not user:
        return None
    if not verify_password(password, user.password_hash):
        return None
    return user

# Job CRUD
async def create_job(db: AsyncIOMotorDatabase, job_data: JobCreate, owner_id: str, owner_username: str) -> Job:
    """Create a new scan job"""
    job_dict = {
        "id": str(uuid.uuid4()),
        "target": job_data.target,
        "mode": job_data.mode,
        "template_id": job_data.template_id,
        "status": JobStatus.queued,
        "owner_id": owner_id,
        "owner_username": owner_username,
        "started_at": None,
        "finished_at": None,
        "duration": None,
        "config": job_data.config.dict() if job_data.config else {},
        "legal_accepted": job_data.legal_accepted,
        "legal_doc_url": job_data.legal_doc_url,
        "pipeline_status": [],
        "findings_count": {"high": 0, "medium": 0, "low": 0, "info": 0},
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    await db.jobs.insert_one(job_dict)
    return Job(**job_dict)

async def get_job(db: AsyncIOMotorDatabase, job_id: str) -> Optional[Job]:
    """Get job by ID"""
    job = await db.jobs.find_one({"id": job_id})
    if job:
        return Job(**job)
    return None

async def get_jobs(db: AsyncIOMotorDatabase, status: Optional[str] = None, owner_id: Optional[str] = None, limit: int = 100) -> List[Job]:
    """Get all jobs with optional filters"""
    query = {}
    if status:
        query["status"] = status
    if owner_id:
        query["owner_id"] = owner_id
    
    jobs = await db.jobs.find(query).sort("created_at", -1).limit(limit).to_list(limit)
    return [Job(**job) for job in jobs]

async def update_job_status(db: AsyncIOMotorDatabase, job_id: str, status: JobStatus, **kwargs) -> Optional[Job]:
    """Update job status"""
    update_data = {
        "status": status,
        "updated_at": datetime.utcnow()
    }
    update_data.update(kwargs)
    
    await db.jobs.update_one(
        {"id": job_id},
        {"$set": update_data}
    )
    return await get_job(db, job_id)

async def delete_job(db: AsyncIOMotorDatabase, job_id: str) -> bool:
    """Delete job and related data"""
    # Delete job
    result = await db.jobs.delete_one({"id": job_id})
    # Delete related findings and logs
    await db.findings.delete_many({"job_id": job_id})
    await db.logs.delete_many({"job_id": job_id})
    return result.deleted_count > 0

# Finding CRUD
async def create_finding(db: AsyncIOMotorDatabase, finding_data: FindingCreate) -> Finding:
    """Create a new finding"""
    finding_dict = {
        "id": str(uuid.uuid4()),
        **finding_data.dict(),
        "status": "open",
        "detected_at": datetime.utcnow(),
        "resolved_at": None,
        "created_at": datetime.utcnow()
    }
    await db.findings.insert_one(finding_dict)
    
    # Update job findings count
    await db.jobs.update_one(
        {"id": finding_data.job_id},
        {"$inc": {f"findings_count.{finding_data.severity}": 1}}
    )
    
    return Finding(**finding_dict)

async def get_findings(db: AsyncIOMotorDatabase, job_id: str) -> List[Finding]:
    """Get all findings for a job"""
    findings = await db.findings.find({"job_id": job_id}).sort("detected_at", -1).to_list(1000)
    return [Finding(**finding) for finding in findings]

async def get_finding(db: AsyncIOMotorDatabase, finding_id: str) -> Optional[Finding]:
    """Get finding by ID"""
    finding = await db.findings.find_one({"id": finding_id})
    if finding:
        return Finding(**finding)
    return None

async def update_finding(db: AsyncIOMotorDatabase, finding_id: str, update_data: FindingUpdate) -> Optional[Finding]:
    """Update finding"""
    update_dict = {k: v for k, v in update_data.dict().items() if v is not None}
    
    if update_data.status == "resolved":
        update_dict["resolved_at"] = datetime.utcnow()
    
    await db.findings.update_one(
        {"id": finding_id},
        {"$set": update_dict}
    )
    return await get_finding(db, finding_id)

# Template CRUD
async def create_template(db: AsyncIOMotorDatabase, template_data: TemplateCreate) -> Template:
    """Create a new template"""
    template_dict = {
        "id": str(uuid.uuid4()),
        **template_data.dict(),
        "created_at": datetime.utcnow()
    }
    await db.templates.insert_one(template_dict)
    return Template(**template_dict)

async def get_templates(db: AsyncIOMotorDatabase) -> List[Template]:
    """Get all templates"""
    templates = await db.templates.find().to_list(100)
    return [Template(**template) for template in templates]

async def get_template(db: AsyncIOMotorDatabase, template_id: str) -> Optional[Template]:
    """Get template by ID"""
    template = await db.templates.find_one({"id": template_id})
    if template:
        return Template(**template)
    return None

async def delete_template(db: AsyncIOMotorDatabase, template_id: str) -> bool:
    """Delete template"""
    result = await db.templates.delete_one({"id": template_id})
    return result.deleted_count > 0

# Log CRUD
async def create_log(db: AsyncIOMotorDatabase, log_data: LogCreate) -> Log:
    """Create a new log entry"""
    log_dict = {
        "id": str(uuid.uuid4()),
        **log_data.dict(),
        "timestamp": datetime.utcnow()
    }
    await db.logs.insert_one(log_dict)
    return Log(**log_dict)

async def get_logs(db: AsyncIOMotorDatabase, job_id: str, tool: Optional[str] = None, limit: int = 1000) -> List[Log]:
    """Get logs for a job"""
    query = {"job_id": job_id}
    if tool:
        query["tool"] = tool
    
    logs = await db.logs.find(query).sort("timestamp", 1).limit(limit).to_list(limit)
    return [Log(**log) for log in logs]

# Stats
async def get_dashboard_stats(db: AsyncIOMotorDatabase) -> DashboardStats:
    """Get dashboard statistics"""
    # Count running jobs
    running_jobs = await db.jobs.count_documents({"status": JobStatus.running})
    
    # Count completed today
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    completed_today = await db.jobs.count_documents({
        "status": JobStatus.completed,
        "finished_at": {"$gte": today_start}
    })
    
    # Count high severity open findings
    high_severity_open = await db.findings.count_documents({
        "severity": "high",
        "status": "open"
    })
    
    # Count scans this week
    week_start = datetime.utcnow() - timedelta(days=7)
    total_scans_this_week = await db.jobs.count_documents({
        "created_at": {"$gte": week_start}
    })
    
    # Most scanned target (placeholder)
    most_scanned_target = "app.example.com"
    
    return DashboardStats(
        running_jobs=running_jobs,
        completed_today=completed_today,
        high_severity_open=high_severity_open,
        total_scans_this_week=total_scans_this_week,
        average_duration="1h 45m",
        most_scanned_target=most_scanned_target
    )

# Settings
async def get_settings(db: AsyncIOMotorDatabase) -> SystemSettings:
    """Get system settings"""
    settings = await db.settings.find_one({"_id": "system"})
    if settings:
        return SystemSettings(**{k: v for k, v in settings.items() if k != "_id"})
    # Return defaults if not found
    return SystemSettings()

async def update_settings(db: AsyncIOMotorDatabase, settings_data: SystemSettings) -> SystemSettings:
    """Update system settings"""
    await db.settings.update_one(
        {"_id": "system"},
        {"$set": settings_data.dict()},
        upsert=True
    )
    return settings_data

# Initialize default templates
async def init_default_templates(db: AsyncIOMotorDatabase):
    """Initialize default scan templates if they don't exist"""
    count = await db.templates.count_documents({})
    if count == 0:
        fast_template = TemplateCreate(
            name="Fast Scan",
            mode="fast",
            description="Quick surface reconnaissance with minimal intrusion",
            tools=["httpx", "nmap", "nuclei", "dalfox"],
            estimated_duration="15-30 minutes",
            flags={
                "httpx": "-silent -status-code -title",
                "nmap": "-F -sV",
                "nuclei": "-severity high,critical",
                "dalfox": "-silence"
            }
        )
        await create_template(db, fast_template)
        
        deep_template = TemplateCreate(
            name="Deep Scan",
            mode="deep",
            description="Comprehensive and intensive testing with exploitation attempts",
            tools=["httpx", "nmap", "nuclei", "sqlmap", "katana", "nikto", "dalfox"],
            estimated_duration="2-4 hours",
            flags={
                "httpx": "-tech-detect -cdn -csp",
                "nmap": "-A -sV -sC",
                "nuclei": "-severity high,critical,medium",
                "sqlmap": "--batch --level=3",
                "katana": "-depth 3",
                "nikto": "-Tuning 123456789",
                "dalfox": "-blind"
            }
        )
        await create_template(db, deep_template)
