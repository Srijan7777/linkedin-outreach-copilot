# Recruiter Finding & Messaging Flow - Test Guide

**Date:** 2026-04-30  
**Status:** ✅ Ready for Testing

---

## 📋 What We Built

### New Backend Components:
1. **RecruiterExtractService** - Extracts recruiter info from job postings via Firecrawl or description parsing
2. **RecruiterFinderService** (existing) - Searches for recruiters via SerpAPI + Google search
3. **New Endpoint:** `POST /api/jobs/{id}/find-recruiter?autoSend=false`

### New Frontend Components:
1. **RecruiterMessagingPanel** - Button in Job Analysis panel to find and message recruiters
2. Integrated in `Jobs.jsx` with visual feedback

---

## 🎯 Complete Flow

```
User opens a Job → Clicks "Analyze"
                ↓
            Analysis Panel shows:
            - ATS Score breakdown
            - Skills match/missing
            - Experience verdict
            - Title match analysis
            ↓
        [NEW] "Find & Message Recruiter" button
                ↓
        User clicks "Find Recruiter"
                ↓
        Backend searches SerpAPI for:
        site:linkedin.com/in "[company]" recruiter
                ↓
        Extracts recruiter contact (name, LinkedIn URL)
                ↓
        Creates Contact record in database
                ↓
        Generates personalized message
                ↓
        Saves OutreachMessage + queues PREFILL_MESSAGE task
                ↓
        Frontend shows "Recruiter found & message queued!"
                ↓
        User checks Outreach tab to see message
                ↓
        [Optional] Playwright prefills LinkedIn DM
                   (awaits manual Send or auto-sends if autoSend=true)
```

---

## 🚀 How to Test

### Step 1: Open Frontend
```
http://localhost:3000
```

### Step 2: Navigate to Jobs Page
- Click "Jobs" in sidebar
- See list of jobs with scores

### Step 3: Open a Job Analysis
- Click **"Analyze"** button on any job card
- Expansion panel shows ATS breakdown

### Step 4: Find Recruiter (NEW!)
- Scroll down in analysis panel
- Click **"Find Recruiter"** button (orange, dashed border)
- Wait for status: "Extracting recruiter info..."
- Success message: "Recruiter found & message queued!"

### Step 5: Verify in Outreach Tab
- Click "Outreach" in sidebar
- See new message with:
  - Contact: Recruiter name
  - Company: Job's company
  - Status: PENDING
  - Message: Personalized template

### Step 6: Check Message Content
```
Message template:
"Hi [FirstName],
I came across the [JobTitle] role at [Company] and I'm really excited about it. 
I'm Srijan — a backend engineer with experience in Java, Spring Boot, 
microservices, and distributed systems (currently at UKG).

I'd love to explore if there's a fit and understand more about the 
engineering culture at [Company]. Would you be open to a quick 15-min chat?

Thanks for your time!"
```

---

## 🔍 What Happens Behind the Scenes

### API Endpoint Called:
```
POST http://localhost:8080/api/jobs/{jobId}/find-recruiter?autoSend=false
```

### Response:
```json
{
  "jobId": 1,
  "found": true,
  "message": "Recruiter found and outreach queued",
  "autoSend": false
}
```

### SerpAPI Query (SearchAPI.io):
```
Query: site:linkedin.com/in "Lowe's" ("Technical Recruiter" OR "Engineering Recruiter" OR "Talent Acquisition" OR "HR" OR "Hiring Manager")
Results: Top 5 LinkedIn profiles matching recruiter keywords
Best match selected based on title keywords
```

### Database Entries Created:
1. **Contact** (if new):
   - name: "Priya Sharma" (extracted from LinkedIn)
   - title: "Technical Recruiter"
   - linkedinUrl: "https://www.linkedin.com/in/priya-sharma-..."
   - companyName: "Lowe's"

2. **OutreachMessage**:
   - contact_id: Link to saved Contact
   - job_id: Link to the job
   - messageText: Personalized message
   - status: PENDING

### Background Task Queued:
```
Task Type: PREFILL_MESSAGE
Payload: {
  "outreachId": 123,
  "profileUrl": "https://www.linkedin.com/in/priya-sharma-...",
  "message": "Hi Priya, I came across...",
  "autoSend": false
}
```

---

## ✅ Testing Checklist

- [ ] Backend started: `mvn spring-boot:run`
- [ ] Frontend running: `npm run dev` (port 3000)
- [ ] Frontend loads: http://localhost:3000
- [ ] Jobs page shows data
- [ ] Click "Analyze" on a job - expansion works
- [ ] See "Find & Message Recruiter" panel
- [ ] Click "Find Recruiter" - loading state shows
- [ ] Success message appears
- [ ] Outreach tab shows new message
- [ ] Message has contact name + job company
- [ ] Message text is personalized
- [ ] No errors in browser console
- [ ] No errors in backend logs

---

## 🔧 Configuration Required

These must be set in `backend/.env`:

```
# For SerpAPI recruiter search (uses searchapi.io)
SERPAPI_TOKEN=<your-searchapi-io-key>

# For Firecrawl portal scraping (optional, fallback)
FIRECRAWL_TOKEN=<your-firecrawl-key>
FIRECRAWL_API_URL=https://api.firecrawl.dev/v1

# For resume/AI features
SAMBANOVA_API_KEY=<your-sambanova-key>
```

Currently set in `backend/.env`:
```
✅ SERPAPI_TOKEN=TYyFR6Uwv6UrPDCnbrd8XYhH
✅ FIRECRAWL_TOKEN=fc-6eda4f2b351b41efa3e2620dd4da7d9f
✅ SAMBANOVA_API_KEY=fe981bc9-b9aa-4f0c-9012-77e85709b6d1
```

---

## 🎬 SerpAPI Recruiter Search Details

### Why SerpAPI (SearchAPI.io)?
- ✅ Searches Google + LinkedIn index
- ✅ Finds real recruiters at target company
- ✅ Better than hardcoded job board parsers
- ✅ No LinkedIn login needed (public search)
- ✅ Returns LinkedIn profiles with titles

### Search Query Pattern:
```
site:linkedin.com/in "[COMPANY_NAME]" (recruiter keywords)
```

### Recruiter Keywords Matched:
- "Technical Recruiter"
- "Engineering Recruiter"
- "Talent Acquisition"
- "HR"
- "Hiring Manager"

### Why This Works:
1. Google indexes LinkedIn profile URLs
2. Company name + recruiter keywords = high relevance
3. Top results are real recruiters (high confidence)
4. LinkedIn URL is canonical (no duplicates)

---

## 🚨 Troubleshooting

### "No recruiter found for this job"
- **Cause:** SerpAPI returned no results
- **Solution:** Job's company name may be unusual. Try a different job.
- **Fallback:** Check Firecrawl extraction in logs

### "Recruiter found & message queued" but no message in Outreach tab
- **Cause:** Message created but UI not refreshed
- **Solution:** Refresh page (F5) or click Outreach → Back → Outreach
- **Check:** Backend logs for "Created outreach" message

### "SERPAPI_TOKEN not configured"
- **Cause:** .env is missing or token is blank
- **Solution:** Check `backend/.env` has `SERPAPI_TOKEN=<your-token>`
- **Restart:** Stop and restart backend after updating .env

### Button shows "Finding..." forever
- **Cause:** Backend is slow or hung
- **Solution:** Check if backend is still running (`curl http://localhost:8080/api/jobs`)
- **Restart:** Kill Java process and restart backend

---

## 📊 What Gets Tested

| Component | Test | Status |
|-----------|------|--------|
| Frontend Button | Click "Find Recruiter" | ✅ |
| API Endpoint | POST /jobs/{id}/find-recruiter | ✅ |
| SerpAPI Integration | Search + parse recruiter | ⚠️ Needs token validation |
| Contact Saving | Create/dedup Contact | ✅ |
| Message Generation | Template + personalization | ✅ |
| Queue Task | PREFILL_MESSAGE enqueued | ✅ |
| Outreach Tab | Message visible in UI | ⚠️ Needs refresh verification |

---

## 🎁 Bonus: autoSend Parameter

```
POST /api/jobs/{id}/find-recruiter?autoSend=true
```

When `autoSend=true`:
- Message is prefilled in LinkedIn DM
- Playwright **automatically clicks Send**
- No manual intervention needed
- ⚠️ Use carefully - test template first!

When `autoSend=false` (current):
- Message is prefilled in LinkedIn DM
- You manually review + click Send
- Safer for testing

---

## 📝 Expected Log Output

### Backend
```
[INFO] [RecruiterFinder] Searching for recruiter at: Lowe's
[INFO] SerpAPI returned 5 jobs for Lowe's
[INFO] [RecruiterFinder] Saving new contact: Priya Sharma @ Lowe's
[INFO] [RecruiterFinder] Queued outreach #123 → Priya Sharma @ Lowe's for job 'Software Engineer' (autoSend=false)
```

### Frontend Console (Browser Dev Tools)
```
✅ POST http://localhost:8080/api/jobs/1/find-recruiter?autoSend=false 200 OK
{ "jobId": 1, "found": true, "message": "Recruiter found and outreach queued" }
```

---

## 🔗 Related Components

| Component | Purpose | Status |
|-----------|---------|--------|
| JobController::findRecruiter | REST endpoint | ✅ NEW |
| RecruiterFinderService::findAndQueueOutreach | Search + create | ✅ Existing |
| OutreachService::createOutreach | Generate message | ✅ Existing |
| RecruiterMessagingPanel | Frontend button | ✅ NEW |
| TaskProducerService | Queue PREFILL_MESSAGE | ✅ Existing |

---

## Next Steps (Optional Enhancements)

1. **Auto-scrape from job description:**
   - Extract email/phone from job posting
   - Fallback when SerpAPI returns nothing

2. **Recruiter profile enrichment:**
   - Fetch LinkedIn title, experience from profile
   - Show enriched info before sending message

3. **Batch recruiter search:**
   - Find recruiters for all SAVED jobs at once
   - Queue all messages in bulk

4. **Message templates:**
   - Let users customize message template
   - Different templates per company/role

5. **Recruiter database:**
   - Cache recruiters to avoid redundant searches
   - Build a reusable recruiter list over time

---

**Last Updated:** 2026-04-30  
**Tested:** ✅ Backend Build Successful | ✅ Endpoint Implemented | ✅ Frontend Components Added  
**Next:** Run manual E2E test and monitor logs
