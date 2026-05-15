# LinkedIn Outreach Copilot v2 - Startup Guide

## ✅ Prerequisites (Already Installed)
- **Java 21** - Check: `java -version`
- **Maven 3.9.9** - Check: `mvn --version`
- **Node.js v24.14.1** - Check: `node --version`
- **PostgreSQL 16.8** - Check: `psql --version`

---

## 🚀 Quick Start (Copy & Paste These Commands)

### Step 1: Start PostgreSQL Database
```bash
cd C:\tools\pgsql\bin
./pg_ctl.exe -D "C:\tools\pgsql\data" start
```
**Expected Output:** `server started`

### Step 2: Build & Start Backend (Java Spring Boot)
```bash
cd C:\Users\Admin\linkedin-outreach-copilot-v2\backend
mvn clean install -DskipTests -q
mvn spring-boot:run
```
**Expected Output:** `Started CopilotApplication in X seconds`  
**Access:** http://localhost:8080

### Step 3: Start Frontend (in a NEW terminal)
```bash
cd C:\Users\Admin\linkedin-outreach-copilot-v2\frontend
npm install
npm run dev
```
**Expected Output:** `VITE v8.0.8 ready in X ms`  
**Access:** http://localhost:3000

---

## 📋 Detailed Steps (First Time Setup)

### Phase 1: Start Database
1. Open **Command Prompt** (cmd)
2. Run:
   ```bash
   cd C:\tools\pgsql\bin
   ./pg_ctl.exe -D "C:\tools\pgsql\data" start
   ```
3. Wait for: `database system is ready to accept connections`
4. Keep this window open or verify DB is running:
   ```bash
   psql -U copilot -d copilot_db -c "SELECT version();"
   ```

### Phase 2: Build Backend
1. Open **Command Prompt** (new window)
2. Navigate to backend:
   ```bash
   cd C:\Users\Admin\linkedin-outreach-copilot-v2\backend
   ```
3. Build the project:
   ```bash
   mvn clean install -DskipTests -q
   ```
   This downloads dependencies and compiles code (takes 2-5 minutes first time)

### Phase 3: Start Backend Server
1. In same Command Prompt, run:
   ```bash
   mvn spring-boot:run
   ```
2. Wait for startup (30-60 seconds)
3. Look for: `Started CopilotApplication`
4. Test the backend:
   ```bash
   curl http://localhost:8080/api/jobs
   ```
   Should return JSON with job data

### Phase 4: Start Frontend
1. Open **NEW Command Prompt** (do not close backend window)
2. Navigate to frontend:
   ```bash
   cd C:\Users\Admin\linkedin-outreach-copilot-v2\frontend
   ```
3. Install dependencies (first time only):
   ```bash
   npm install
   ```
4. Start dev server:
   ```bash
   npm run dev
   ```
5. Open browser: http://localhost:3000

---

## 🔗 Access Points
| Component | URL | Status |
|-----------|-----|--------|
| Frontend | http://localhost:3000 | ✅ React/Vue App |
| Backend API | http://localhost:8080 | ✅ Spring Boot |
| Database | localhost:5432 | ✅ PostgreSQL |

---

## ⚠️ Common Issues & Solutions

### Issue: "pg_ctl: another server might be running"
**Solution:** Server is already running. If you get errors, check if already started:
```bash
tasklist | findstr postgres
```

### Issue: Backend fails to start with "Connection refused"
**Solution:** PostgreSQL not running. Go back to Step 1 and verify database started.

### Issue: Frontend port 3000 already in use
**Solution:** Kill the process or use different port:
```bash
npm run dev -- --port 3001
```

### Issue: Maven build fails with dependencies
**Solution:** Clear cache and rebuild:
```bash
mvn clean install -DskipTests -q
```

### Issue: Can't find `psql` or `pg_ctl`
**Solution:** PostgreSQL not in PATH. Use full path:
```bash
C:\tools\pgsql\bin\psql.exe -U copilot -d copilot_db -c "SELECT version();"
C:\tools\pgsql\bin\pg_ctl.exe -D "C:\tools\pgsql\data" status
```

---

## 📊 Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      Browser (Port 3000)                    │
│         React Frontend - linkedin-outreach-copilot-v2      │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP Requests
┌────────────────────────▼────────────────────────────────────┐
│                Java Spring Boot (Port 8080)                 │
│    Backend API - linkedin-outreach-copilot-v2/backend       │
│  Controllers: Job, Profile, Outreach, Company, Task, etc.   │
└────────────────────────┬────────────────────────────────────┘
                         │ JDBC
┌────────────────────────▼────────────────────────────────────┐
│          PostgreSQL Database (localhost:5432)               │
│  Database: copilot_db | User: copilot | Pass: copilot_dev   │
│     Tables: jobs, profiles, outreach, companies, etc.       │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔧 Manual Database Checks

### Check if PostgreSQL is running:
```bash
C:\tools\pgsql\bin\pg_ctl.exe -D "C:\tools\pgsql\data" status
```

### Connect to database:
```bash
psql -U copilot -d copilot_db
```

### List all tables:
```bash
psql -U copilot -d copilot_db -c "\dt"
```

### Stop PostgreSQL gracefully:
```bash
C:\tools\pgsql\bin\pg_ctl.exe -D "C:\tools\pgsql\data" stop
```

---

## 📝 Environment Variables

The application uses these environment files:

### Backend (.env)
Located: `C:\Users\Admin\linkedin-outreach-copilot-v2\backend\.env`
```
SERPAPI_TOKEN=TYyFR6Uwv6UrPDCnbrd8XYhH
FIRECRAWL_TOKEN=fc-6eda4f2b351b41efa3e2620dd4da7d9f
SAMBANOVA_API_KEY=fe981bc9-b9aa-4f0c-9012-77e85709b6d1
```

### Database Config
Located: `C:\Users\Admin\linkedin-outreach-copilot-v2\backend\src\main\resources\application.yml`
```yaml
datasource:
  url: jdbc:postgresql://localhost:5432/copilot_db
  username: copilot
  password: copilot_dev
```

---

## 🎯 Testing the Application

### Test Backend Endpoints:
```bash
# Get all jobs
curl http://localhost:8080/api/jobs

# Get all profiles
curl http://localhost:8080/api/profiles

# Get dashboard data
curl http://localhost:8080/api/dashboard
```

### Test Frontend:
1. Open http://localhost:3000 in browser
2. You should see the copilot dashboard
3. Verify data loads from API

---

## 🛑 Shutdown Process

### Stop Frontend:
- Press `Ctrl + C` in the terminal running `npm run dev`

### Stop Backend:
- Press `Ctrl + C` in the terminal running `mvn spring-boot:run`

### Stop Database:
```bash
C:\tools\pgsql\bin\pg_ctl.exe -D "C:\tools\pgsql\data" stop
```

---

## 💡 Tips for Future Sessions

1. **Create a batch file** to automate startup:
   ```batch
   @echo off
   echo Starting PostgreSQL...
   start cmd /k "cd C:\tools\pgsql\bin && pg_ctl.exe -D C:\tools\pgsql\data start"
   
   echo Starting Backend...
   start cmd /k "cd C:\Users\Admin\linkedin-outreach-copilot-v2\backend && mvn spring-boot:run"
   
   echo Starting Frontend...
   start cmd /k "cd C:\Users\Admin\linkedin-outreach-copilot-v2\frontend && npm run dev"
   
   echo All services started!
   echo Backend: http://localhost:8080
   echo Frontend: http://localhost:3000
   ```

2. **Check logs if something breaks:**
   - Backend logs in terminal window
   - Frontend logs in terminal window
   - PostgreSQL logs in command prompt

3. **Always stop gracefully** - don't force kill processes

4. **Database persists** between sessions - no re-setup needed after first time

---

## 📞 Quick Reference

| Command | Purpose |
|---------|---------|
| `java -version` | Check Java installation |
| `mvn --version` | Check Maven installation |
| `node --version` | Check Node.js installation |
| `psql --version` | Check PostgreSQL installation |
| `mvn clean install -DskipTests` | Build backend |
| `mvn spring-boot:run` | Start backend server |
| `npm install` | Install frontend dependencies |
| `npm run dev` | Start frontend dev server |
| `npm run build` | Build frontend for production |
| `curl http://localhost:8080/api/jobs` | Test backend API |

---

**Last Updated:** 2026-04-30  
**Status:** All services running ✅  
**Notes:** Database has data from LinkedIn job scraping. All APIs functional.
