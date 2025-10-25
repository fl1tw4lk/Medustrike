from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum

# Enums
class UserRole(str, Enum):
    admin = "admin"
    operator = "operator"
    reviewer = "reviewer"

class ScanMode(str, Enum):
    fast = "fast"
    deep = "deep"

class JobStatus(str, Enum):
    queued = "queued"
    running = "running"
    completed = "completed"
    failed = "failed"
    cancelled = "cancelled"
    paused = "paused"

class Severity(str, Enum):
    high = "high"
    medium = "medium"
    low = "low"
    info = "info"

class FindingStatus(str, Enum):
    open = "open"
    resolved = "resolved"
    false_positive = "false_positive"

class LogLevel(str, Enum):
    info = "info"
    success = "success"
    warning = "warning"
    error = "error"

# User Models
class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class User(BaseModel):
    id: str
    username: str
    email: str
    role: UserRole = UserRole.operator
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserInDB(User):
    password_hash: str

# Job Models
class JobConfig(BaseModel):
    custom_flags: Optional[str] = None
    exclude_paths: Optional[List[str]] = None
    max_duration: Optional[int] = 4
    rate_limit: Optional[int] = 100

class PipelineStep(BaseModel):
    step: str
    status: str
    duration: Optional[str] = None

class FindingsCount(BaseModel):
    high: int = 0
    medium: int = 0
    low: int = 0
    info: int = 0

class JobCreate(BaseModel):
    target: str
    mode: ScanMode
    template_id: str
    config: Optional[JobConfig] = None
    legal_accepted: bool
    legal_doc_url: Optional[str] = None

class Job(BaseModel):
    id: str
    target: str
    mode: ScanMode
    template_id: str
    status: JobStatus
    owner_id: str
    owner_username: Optional[str] = None
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None
    duration: Optional[str] = None
    config: JobConfig = Field(default_factory=JobConfig)
    legal_accepted: bool
    legal_doc_url: Optional[str] = None
    pipeline_status: List[PipelineStep] = Field(default_factory=list)
    findings_count: FindingsCount = Field(default_factory=FindingsCount)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

# Finding Models
class Evidence(BaseModel):
    request: str
    response: str
    tool: str
    raw_output: Optional[str] = None

class FindingCreate(BaseModel):
    job_id: str
    title: str
    severity: Severity
    cvss: float
    endpoints: List[str]
    description: str
    evidence: Evidence
    remediation: str
    references: List[str] = Field(default_factory=list)

class Finding(BaseModel):
    id: str
    job_id: str
    title: str
    severity: Severity
    cvss: float
    endpoints: List[str]
    description: str
    evidence: Evidence
    remediation: str
    references: List[str] = Field(default_factory=list)
    status: FindingStatus = FindingStatus.open
    detected_at: datetime = Field(default_factory=datetime.utcnow)
    resolved_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class FindingUpdate(BaseModel):
    status: Optional[FindingStatus] = None

# Template Models
class TemplateCreate(BaseModel):
    name: str
    mode: ScanMode
    description: str
    tools: List[str]
    estimated_duration: str
    flags: Dict[str, str] = Field(default_factory=dict)

class Template(BaseModel):
    id: str
    name: str
    mode: ScanMode
    description: str
    tools: List[str]
    estimated_duration: str
    flags: Dict[str, str]
    created_at: datetime = Field(default_factory=datetime.utcnow)

# Log Models
class LogCreate(BaseModel):
    job_id: str
    tool: str
    level: LogLevel
    message: str

class Log(BaseModel):
    id: str
    job_id: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    tool: str
    level: LogLevel
    message: str

# Stats Models
class DashboardStats(BaseModel):
    running_jobs: int
    completed_today: int
    high_severity_open: int
    total_scans_this_week: int
    average_duration: str
    most_scanned_target: str

# Settings Models
class SystemSettings(BaseModel):
    max_concurrent_jobs: int = 5
    default_timeout_hours: int = 4
    webhook_url: Optional[str] = None
    allowlist: List[str] = Field(default_factory=list)
    denylist: List[str] = Field(default_factory=list)
    rate_limit: int = 100

# Response Models
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

class MessageResponse(BaseModel):
    message: str
    data: Optional[Any] = None
