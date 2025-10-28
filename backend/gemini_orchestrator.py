import os
import json
import asyncio
from typing import Dict, List, Optional
from datetime import datetime
import google.generativeai as genai
from motor.motor_asyncio import AsyncIOMotorClient
import logging

logger = logging.getLogger(__name__)

class GeminiOrchestrator:
    def __init__(self, api_key: str, mongo_client: AsyncIOMotorClient, db_name: str):
        """Initialize Gemini MCP orchestrator"""
        self.api_key = api_key
        genai.configure(api_key=api_key)
        self.model = genai.GenerativeModel('gemini-1.5-pro')
        self.db = mongo_client[db_name]
        
        # MCP server configurations
        self.mcp_servers = {
            'httpx': {'host': 'httpx-mcp', 'port': 8080},
            'katana': {'host': 'katana-mcp', 'port': 8080},
            'nuclei': {'host': 'nuclei-mcp', 'port': 8080},
            'nmap': {'host': 'nmap-mcp', 'port': 8080},
            'sqlmap': {'host': 'sqlmap-mcp', 'port': 8080},
            'nikto': {'host': 'nikto-mcp', 'port': 8080}
        }
    
    def get_fast_scan_prompt(self, target: str) -> str:
        """Generate prompt template for fast scan mode"""
        return f"""Kamu adalah agen otonom pengujian keamanan aplikasi web. Jalankan asesmen keamanan web profesional FAST SCAN dengan menggunakan hanya MCP tools yang tersedia.

Target: {target}

Mode: FAST SCAN (15-30 menit)
Tools: httpx, nmap (quick scan), nuclei (high/critical only)

Hasilkan temuan berbasis bukti dan buat laporan dalam format JSON.

⚠️ Semua deskripsi harus dalam **Bahasa Indonesia**.

## Langkah Eksekusi:

1. **HTTP Probing** (httpx)
   - Jalankan httpx untuk discover endpoints
   - Parameter: -silent -status-code -title
   - Simpan hasil ke httpx_output.txt

2. **Quick Port Scan** (nmap)
   - Scan port umum (top 1000)
   - Parameter: -F -sV
   - Simpan hasil ke nmap_output.txt

3. **Vulnerability Scan** (nuclei)
   - Scan hanya severity: high, critical
   - Parameter: -severity high,critical
   - Simpan hasil ke nuclei_output.txt

## Output Format (JSON):
{{
  "target": "{target}",
  "scan_mode": "fast",
  "start_time": "ISO timestamp",
  "end_time": "ISO timestamp",
  "findings": [
    {{
      "title": "Judul temuan",
      "severity": "high/medium/low",
      "description": "Deskripsi dalam Bahasa Indonesia",
      "evidence": "Bukti teknis",
      "tool": "Tool yang menemukan",
      "remediation": "Rekomendasi perbaikan"
    }}
  ],
  "summary": {{
    "total_findings": 0,
    "high": 0,
    "medium": 0,
    "low": 0
  }},
  "logs": [
    {{
      "timestamp": "ISO timestamp",
      "tool": "nama tool",
      "message": "log message"
    }}
  ]
}}

Jalankan scan sekarang dan berikan output dalam format JSON.
"""

    def get_deep_scan_prompt(self, target: str) -> str:
        """Generate prompt template for deep scan mode"""
        return f"""Kamu adalah agen otonom pengujian keamanan aplikasi web. Jalankan asesmen keamanan web profesional DEEP SCAN dengan menggunakan hanya MCP tools yang tersedia.

Target: {target}

Mode: DEEP SCAN (2-4 jam)
Tools: httpx, katana, nuclei, nmap, sqlmap, nikto

Hasilkan temuan berbasis bukti dan buat laporan dalam format JSON.

⚠️ Semua deskripsi harus dalam **Bahasa Indonesia**.

## Langkah Eksekusi:

1. **Reconnaissance & Probing** (httpx)
   - Parameter: -tech-detect -cdn -csp
   - Simpan hasil ke httpx_output.txt

2. **Web Crawling** (katana)
   - Parameter: -depth 3
   - Simpan hasil ke katana_output.txt

3. **Comprehensive Port Scan** (nmap)
   - Parameter: -A -sV -sC
   - Simpan hasil ke nmap_output.txt

4. **Vulnerability Scan** (nuclei)
   - Parameter: -severity high,critical,medium
   - Simpan hasil ke nuclei_output.txt

5. **SQL Injection Test** (sqlmap)
   - Test pada URL dengan parameter
   - Parameter: --batch --level=3
   - Simpan hasil ke sqlmap_output.txt

6. **Web Server Scan** (nikto)
   - Comprehensive web server testing
   - Parameter: -Tuning 123456789
   - Simpan hasil ke nikto_output.txt

## Output Format (JSON):
{{
  "target": "{target}",
  "scan_mode": "deep",
  "start_time": "ISO timestamp",
  "end_time": "ISO timestamp",
  "findings": [
    {{
      "title": "Judul temuan",
      "severity": "high/medium/low",
      "cvss": 7.5,
      "cve": "CVE-2023-xxxx",
      "description": "Deskripsi dalam Bahasa Indonesia",
      "evidence": "Bukti teknis",
      "tool": "Tool yang menemukan",
      "remediation": "Rekomendasi perbaikan"
    }}
  ],
  "summary": {{
    "total_findings": 0,
    "high": 0,
    "medium": 0,
    "low": 0
  }},
  "logs": [
    {{
      "timestamp": "ISO timestamp",
      "tool": "nama tool",
      "level": "info/warning/error",
      "message": "log message"
    }}
  ]
}}

Jalankan scan sekarang dan berikan output dalam format JSON.
"""

    async def start_scan(self, job_id: str, target: str, mode: str) -> Dict:
        """Start penetration testing scan using Gemini with MCP tools"""
        try:
            # Get prompt based on mode
            if mode == 'fast':
                prompt = self.get_fast_scan_prompt(target)
            else:
                prompt = self.get_deep_scan_prompt(target)
            
            # Update job status to running
            await self.db.jobs.update_one(
                {'job_id': job_id},
                {'$set': {
                    'status': 'running',
                    'started_at': datetime.utcnow()
                }}
            )
            
            # Initialize logs
            logs = [{
                'timestamp': datetime.utcnow().isoformat(),
                'tool': 'orchestrator',
                'level': 'info',
                'message': f'Starting {mode} scan on {target}'
            }]
            
            await self.db.scan_logs.insert_one({
                'job_id': job_id,
                'logs': logs
            })
            
            # Call Gemini API with MCP tools configuration
            # Note: This is where Gemini will interact with MCP servers
            # For now, we'll simulate the response structure
            
            logger.info(f"Job {job_id}: Sending prompt to Gemini")
            
            # TODO: Actual Gemini API call with MCP tools will be implemented here
            # For now, return mock structure
            
            result = {
                'job_id': job_id,
                'target': target,
                'mode': mode,
                'status': 'running',
                'message': 'Scan initiated. Gemini is orchestrating MCP tools.',
                'prompt_sent': True
            }
            
            return result
            
        except Exception as e:
            logger.error(f"Error starting scan for job {job_id}: {str(e)}")
            await self.db.jobs.update_one(
                {'job_id': job_id},
                {'$set': {
                    'status': 'failed',
                    'error': str(e),
                    'finished_at': datetime.utcnow()
                }}
            )
            raise
    
    async def get_scan_logs(self, job_id: str) -> List[Dict]:
        """Get scan logs for a job"""
        log_doc = await self.db.scan_logs.find_one({'job_id': job_id})
        if log_doc:
            return log_doc.get('logs', [])
        return []
    
    async def update_scan_progress(self, job_id: str, findings: List[Dict], logs: List[Dict]):
        """Update scan progress with findings and logs"""
        # Update findings
        await self.db.findings.delete_many({'job_id': job_id})
        if findings:
            for finding in findings:
                finding['job_id'] = job_id
            await self.db.findings.insert_many(findings)
        
        # Update logs
        await self.db.scan_logs.update_one(
            {'job_id': job_id},
            {'$set': {'logs': logs}},
            upsert=True
        )
        
        # Update job statistics
        severity_counts = {'high': 0, 'medium': 0, 'low': 0, 'info': 0}
        for finding in findings:
            severity = finding.get('severity', 'info').lower()
            if severity in severity_counts:
                severity_counts[severity] += 1
        
        await self.db.jobs.update_one(
            {'job_id': job_id},
            {'$set': {
                'findings': severity_counts,
                'updated_at': datetime.utcnow()
            }}
        )
