# Campus Placement Helper

A full-stack **MERN + Multer** backend engineering project designed to streamline university campus placements. It connects **Students** and the **Training & Placement Office (TPO / Admin)** through an authenticated REST API with PDF resume/job-description handling, automated academic eligibility verification, application tracking, interview prep sharing, and MongoDB aggregation analytics.

---

## Tech Stack

- **Runtime & Framework:** Node.js, Express.js (`nodemon` for hot-reload development)
- **Database & ODM:** MongoDB, Mongoose (schemas, compound unique indexes, aggregation pipelines)
- **File Uploads:** Multer (`diskStorage`, MIME & extension validation, size limits, automatic old-file cleanup)
- **Security & Auth:** JWT (`jsonwebtoken`), `bcryptjs` password hashing, `helmet`, `cors`, `express-rate-limit`, `express-validator`
- **Frontend:** React 18 (Vite, React Router, Axios)
- **API Testing & Docs:** Postman Collection + Environment (`postman/`), Node Test Runner + Supertest (`backend/tests/api.test.js`)
- **Containerization:** Docker & Docker Compose (`Dockerfile`, `docker-compose.yml`)

---

## Architecture Overview

```mermaid
flowchart LR
  Client["React Frontend (Vite / Nginx)"] -->|Axios + Bearer JWT| API["Express.js REST API (/api/v1)"]
  Postman["Postman Collection"] -->|HTTP / Multipart Form-Data| API
  API --> MW["Security, Auth, Validation & Multer Middlewares"]
  MW --> CTRL["Modular Controllers"]
  CTRL --> DB[("MongoDB via Mongoose")]
  MW --> FS[("Local Storage: uploads/resumes & uploads/jds")]
```

---

## Project Structure

```text
campus-placement-helper/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js (env validation), db.js (Mongoose connection)
│   │   ├── controllers/     # auth, profile, drive, application, prep, analytics
│   │   ├── middlewares/     # auth (JWT + RBAC), upload (Multer), validate, errorHandler
│   │   ├── models/          # User, Drive, Application, PrepResource
│   │   ├── routes/          # Modular v1 REST routes + /health
│   │   ├── utils/           # ApiError, asyncHandler, fileHelper, seed.js
│   │   ├── validators/      # express-validator rule sets
│   │   ├── app.js           # Express app configuration
│   │   └── server.js        # Server bootstrap & graceful shutdown
│   ├── tests/               # Supertest + node:test integration suite
│   ├── uploads/             # Multer storage (resumes/ and jds/)
│   ├── Dockerfile
│   ├── nodemon.json
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios instance with JWT interceptor
│   │   ├── components/      # Navbar, ProtectedRoute
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Login, Register, Drives, Applications, Profile, Prep, Analytics
│   │   └── styles/          # Global stylesheet
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── postman/
│   ├── Campus_Placement_Helper.postman_collection.json
│   └── Campus_Placement_Helper.postman_environment.json
├── docs/
│   └── VIVA_GUIDE.md
├── docker-compose.yml
└── README.md
```

---

## Local Setup & Running

### 1. Prerequisites
- **Node.js** v20+ (tested on v24)
- **MongoDB** running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### 2. Backend Setup (with `nodemon`)
```bash
cd backend
cp .env.example .env
npm install
npm run seed       # Populates demo TPO Admin, Students, Drives, Applications, Prep Posts & sample PDFs
npm run dev        # Starts Express API on http://localhost:5000 using nodemon
```

#### Backend Environment Variables (`backend/.env`)
| Variable | Description | Default |
|---|---|---|
| `NODE_ENV` | `development`, `production`, or `test` | `development` |
| `PORT` | Backend HTTP port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/campus_placement_helper` |
| `JWT_SECRET` | Secret key used to sign JWT tokens | *(required)* |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `CLIENT_ORIGIN` | Allowed CORS origins (comma-separated) | `http://localhost:5173` |
| `MAX_FILE_SIZE_MB` | Multer max PDF upload size in MB | `2` |

### 3. Frontend Setup (React + Vite)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev        # Starts React app on http://localhost:5173
```

### 4. Demo Accounts (Created by `npm run seed`)
| Role | Email | Password | Notes |
|---|---|---|---|
| **TPO Admin** | `tpo@campus.edu` | `Password123!` | Can post drives + JD PDFs, manage applicants, view analytics |
| **Student 1** | `aarav@campus.edu` | `Password123!` | CSE, 8.75 CGPA, 0 backlogs, resume uploaded |
| **Student 2** | `priya@campus.edu` | `Password123!` | IT, 9.15 CGPA, Placed at FinEdge |
| **Student 3** | `rohan@campus.edu` | `Password123!` | ECE, 6.4 CGPA, 1 backlog (demonstrates eligibility gating) |

---

## REST API Documentation (`/api/v1`)

| Module | Method | Endpoint | Access | Description |
|---|---|---|---|---|
| **Health** | `GET` | `/health` | Public | Server & MongoDB health check |
| **Auth** | `POST` | `/auth/register` | Public | Register student or admin, returns JWT |
| **Auth** | `POST` | `/auth/login` | Public | Authenticate with email/password, returns JWT |
| **Auth** | `GET` | `/auth/me` | Protected | Fetch logged-in user profile |
| **Auth** | `PATCH` | `/auth/profile` | Protected | Update academic CGPA, branch, skills, links |
| **Auth** | `PATCH` | `/auth/change-password` | Protected | Verify current password & update hash |
| **Resume** | `POST` | `/profile/resume` | Protected | Upload PDF resume via **Multer** (`resume` field) |
| **Resume** | `GET` | `/profile/resume` | Protected | Download/view own resume PDF |
| **Resume** | `GET` | `/profile/resume/:userId` | Owner / Admin | TPO views applicant's resume PDF |
| **Resume** | `DELETE` | `/profile/resume` | Protected | Delete resume from DB & disk |
| **Drives** | `GET` | `/drives` | Public / Optional Auth | Search, filter (`eligibleOnly=true`), paginate drives |
| **Drives** | `GET` | `/drives/:id` | Public / Optional Auth | Get drive details + student eligibility check |
| **Drives** | `GET` | `/drives/:id/jd` | Public | Download attached Job Description PDF |
| **Drives** | `POST` | `/drives` | Admin | Create drive + optional JD PDF via **Multer** (`jdFile`) |
| **Drives** | `PATCH` | `/drives/:id` | Admin | Update drive details, status, or JD PDF |
| **Drives** | `DELETE` | `/drives/:id` | Admin | Delete drive, JD file, and related applications |
| **Applications** | `POST` | `/applications` | Student | Apply to open drive (checks resume, eligibility & duplicate) |
| **Applications** | `GET` | `/applications/my` | Student | List student's applications & interview schedules |
| **Applications** | `PATCH` | `/applications/:id/withdraw` | Student | Withdraw active application |
| **Applications** | `GET` | `/applications/drive/:driveId` | Admin | View all applicants for a drive |
| **Applications** | `PATCH` | `/applications/:id/status` | Admin | Update status (`Shortlisted`, `Interview Scheduled`, `Selected`, etc.) |
| **Prep Hub** | `GET` | `/prep` | Public | List/search interview experiences |
| **Prep Hub** | `POST` | `/prep` | Protected | Publish interview experience |
| **Prep Hub** | `PATCH` | `/prep/:id` | Author / Admin | Edit interview experience |
| **Prep Hub** | `DELETE` | `/prep/:id` | Author / Admin | Delete interview experience |
| **Prep Hub** | `POST` | `/prep/:id/upvote` | Protected | Toggle upvote on a post |
| **Analytics** | `GET` | `/analytics/overview` | Admin | MongoDB aggregation stats (placement rate, branch stats, funnel) |

---

## Edge Cases & Error Handling

- **Centralized Error Handler** (`backend/src/middlewares/errorHandler.js`): Converts Mongoose `CastError` (400), Mongoose `ValidationError` (400), MongoDB Duplicate Key `11000` (409), `MulterError` `LIMIT_FILE_SIZE` (400), and JWT errors (401) into consistent JSON responses.
- **Multer File Cleanup:** If validation or controller logic fails after Multer writes a file to disk, the temporary file is automatically deleted to prevent orphan files. Replacing a resume or JD also deletes the previous file.
- **Eligibility & Duplicate Guards:** Students cannot apply without a PDF resume, cannot apply past deadline or if ineligible (CGPA/backlogs/branch/batch), and a compound unique index `{ drive: 1, student: 1 }` guarantees zero duplicate applications.

---

## Testing with Postman & Automated Tests

### Postman
1. Import [Campus_Placement_Helper.postman_collection.json](file:///d:/back%20end%20project/postman/Campus_Placement_Helper.postman_collection.json) and [Campus_Placement_Helper.postman_environment.json](file:///d:/back%20end%20project/postman/Campus_Placement_Helper.postman_environment.json) into Postman.
2. Select the **Campus Placement Helper - Local** environment.
3. Run requests in order (Login requests automatically save `studentToken` and `adminToken` into collection variables).
4. For `Upload Resume PDF (Multer)` and `Create Placement Drive (Admin + JD Multer)`, attach any local `.pdf` file in the form-data body.

### Automated Integration Tests
```bash
cd backend
npm test
```
Runs `tests/api.test.js` using Node's native test runner (`node --test`) and `supertest` against MongoDB (`campus_placement_helper_test`), covering auth, RBAC, Multer PDF filtering, eligibility enforcement, duplicate prevention, ownership authorization, and analytics aggregation.

---

## Docker Deployment

Run the entire stack (MongoDB + Backend + React Nginx Frontend) with one command:
```bash
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000/api/v1/health`
