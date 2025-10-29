# Pentest Automation Platform

Platform otomasi penetration testing berbasis AI menggunakan Gemini dan MCP (Model Context Protocol) tools.

## 🎯 Overview

Platform ini mengintegrasikan berbagai security tools (nmap, nuclei, sqlmap, httpx, katana, nikto) sebagai MCP servers yang diorkestrasikan oleh Gemini AI untuk melakukan automated penetration testing.

### Key Features
- ✅ **Automated Pentesting**: Gemini AI mengorkestrasikan security tools
- ✅ **Two Scan Modes**: Fast (15-30 min) & Deep (2-4 hours)  
- ✅ **Real-time Monitoring**: Live logs dan progress tracking
- ✅ **Professional Reports**: Burp Suite-style vulnerability reports
- ✅ **Legal Compliance**: Mandatory legal attestation before scans
- ✅ **Dark Cyber Theme**: Professional security-focused UI

---

## 🚀 Quick Start

### 1. Configure Gemini API Key

⚠️ **PENTING**: Sebelum menggunakan aplikasi, kamu HARUS configure Gemini API key.

**Simpan API key di file**:
```bash
# Buat file untuk menyimpan API key
nano /app/backend/.env
```

**Tambahkan line ini di .env**:
```
GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE
```

**Atau configure via UI**:
1. Login ke `http://localhost:3000`
2. Navigate ke **API Settings**
3. Paste API key
4. Click **Save API Key**

**Get API Key**: https://makersuite.google.com/app/apikey

---

### 2. Start MCP Servers (Optional - untuk actual testing)

```bash
cd /app
docker-compose -f docker-compose-mcp.yml up -d
```

---

### 3. Access Application

- **Frontend**: `http://localhost:3000`
- **Backend API**: `http://localhost:8001`
- **API Docs**: `http://localhost:8001/docs`

---

## 📖 Usage

### Login
Username & password apa saja (mock auth saat ini)

### Create Scan
1. **New Scan** → Enter domain → Select mode (Fast/Deep)
2. ✅ Check legal attestation
3. **Start Scan**

### Monitor
- View real-time logs
- Track pipeline progress
- See findings count

### View Report
- Burp Suite style report
- CVE details
- Evidence & remediation

---

## 📁 Key Files

- `/app/contracts.md` - API contracts & integration protocol
- `/app/README.md` - This file
- `/app/frontend/` - React frontend
- `/app/backend/` - FastAPI backend
- `/app/mcp-servers/` - MCP security tools
- `/app/docker-compose-mcp.yml` - MCP Docker config

---

## 🔐 API Key Storage Location

**Kamu harus simpan Gemini API key di salah satu lokasi ini**:

### Option 1: Backend .env file (Recommended)
```bash
# File location
/app/backend/.env

# Add this line
GEMINI_API_KEY=AIzaSy...your-key-here
```

### Option 2: Via UI (API Settings page)
- Navigate to `/api-settings`
- Paste API key
- Save

---

## 🐛 Troubleshooting

### "Gemini API key not configured" error
➡️ Configure API key via UI atau .env file (lihat di atas)

### MCP servers not running
```bash
cd /app
docker-compose -f docker-compose-mcp.yml up -d
```

### View logs
```bash
# Frontend
tail -f /var/log/supervisor/frontend.out.log

# Backend  
tail -f /var/log/supervisor/backend.out.log
```

---

## 📚 Documentation

- **Full Setup Guide**: Scroll ke bawah
- **API Contracts**: `/app/contracts.md`
- **MCP Tools**: https://github.com/cyproxio/mcp-for-security

---

## ⚠️ DISCLAIMER

Platform ini untuk **authorized security testing ONLY**.  
Unauthorized testing is **ILLEGAL**.  
Always obtain proper authorization before testing any target.

---

---

# FULL DOCUMENTATION

## 🏗️ Architecture

```
┌─────────────────┐
│   Frontend      │
│   (React)       │
└────────┬────────┘
         │ REST API
         ↓
┌─────────────────┐      ┌──────────────────┐
│   Backend       │      │   Gemini API     │
│   (FastAPI)     │─────→│   (MCP Client)   │
└────────┬────────┘      └────────┬─────────┘
         │                        │
         │                        ↓
         │              ┌──────────────────┐
         │              │   MCP Servers    │
         │              │   (Docker)       │
         │              ├──────────────────┤
         │              │ • httpx-mcp      │
         │              │ • katana-mcp     │
         ↓              │ • nuclei-mcp     │
┌─────────────────┐     │ • nmap-mcp       │
│   MongoDB       │     │ • sqlmap-mcp     │
│   (Database)    │     │ • nikto-mcp      │
└─────────────────┘     └──────────────────┘
```

---

## 📋 Prerequisites

- Docker & Docker Compose
- Node.js 18+ & Yarn
- Python 3.10+
- MongoDB
- **Gemini API Key** (required)

---

## 🚀 Full Setup Instructions

### 1. Environment Already Running

Frontend dan Backend sudah berjalan:
- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8001`
- MongoDB: Already configured

### 2. Setup MCP Servers (Docker)

```bash
cd /app
docker-compose -f docker-compose-mcp.yml build
docker-compose -f docker-compose-mcp.yml up -d
docker-compose -f docker-compose-mcp.yml ps
```

### 3. Configure Gemini API Key

#### Method 1: Environment Variable (Recommended)
```bash
echo "GEMINI_API_KEY=your-api-key-here" >> /app/backend/.env
sudo supervisorctl restart backend
```

#### Method 2: Via UI
1. Login: `http://localhost:3000`
2. API Settings → Enter key → Save

---

## 📁 Project Structure

```
/app
├── frontend/                 # React frontend
│   ├── src/
│   │   ├── components/      # UI components
│   │   ├── pages/           # Pages
│   │   └── mock.js          # Mock data
│   └── package.json
├── backend/                  # FastAPI backend
│   ├── server.py            # API endpoints
│   ├── gemini_orchestrator.py
│   └── requirements.txt
├── mcp-servers/             # MCP tools
├── docker-compose-mcp.yml
└── contracts.md             # API docs
```

---

## 📊 API Endpoints

- `POST /api/config/api-key` - Configure Gemini key
- `POST /api/scan/create` - Create scan
- `GET /api/scan/{job_id}` - Get status
- `GET /api/scan/{job_id}/logs` - Get logs
- `GET /api/scan/{job_id}/findings` - Get findings
- `GET /api/jobs` - Get history

Full docs: `/app/contracts.md`

---

## 🎨 Tech Stack

- **Frontend**: React, shadcn/ui, Tailwind CSS, lucide-react
- **Backend**: FastAPI, Motor (MongoDB), Google Generative AI
- **MCP Tools**: httpx, katana, nuclei, nmap, sqlmap, nikto
- **Database**: MongoDB
- **Orchestration**: Gemini 1.5 Pro

---

## 📝 Development Roadmap

- [x] Frontend UI with mock data
- [x] Backend API structure
- [x] Gemini orchestrator
- [x] API Settings page
- [ ] Complete frontend-backend integration
- [ ] MCP servers deployment & testing
- [ ] End-to-end scan testing
- [ ] Production features (2FA, rate limiting, etc)

---

## 🤝 Contributing

1. Read `/app/contracts.md`
2. Follow design guidelines
3. Test with mock data first
4. Integrate with backend
5. Test end-to-end

---

## 📄 License

MIT

---

## 🙏 Credits

- [cyproxio/mcp-for-security](https://github.com/cyproxio/mcp-for-security)
- [weldpua2008/nikto-mcp](https://github.com/weldpua2008/nikto-mcp)
- Google Gemini AI
- shadcn/ui

---

**Made with ❤️ for ethical hacking and authorized security testing**
