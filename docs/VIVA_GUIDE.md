# Presentation & Viva Preparation Guide

This guide maps directly to **Evaluation Component 2: Section B (Presentation / Viva - 25 Marks)**.

---

## 1. Technical Understanding (5 Marks)

- **Node.js & Express.js:** Node uses a non-blocking, event-driven I/O loop. Express structures HTTP handling through sequential middleware (`helmet` -> `cors` -> `morgan` -> `express.json` -> `rateLimit` -> route middleware -> controllers -> `notFoundHandler` -> `errorHandler`).
- **Asynchronous Error Handling:** Instead of repeating `try/catch` in every controller, `backend/src/utils/asyncHandler.js` wraps async handlers and forwards rejected promises to Express's centralized 4-argument `errorHandler(err, req, res, next)`.
- **MongoDB & Mongoose:**
  - `User` pre-save hook (`bcrypt.genSalt(10)` + `bcrypt.hash`) hashes passwords automatically only when `password` is modified.
  - `Application` uses a compound unique index `{ drive: 1, student: 1 }` to prevent duplicate applications at the database level.
  - `analyticsController.js` uses MongoDB Aggregation Pipelines (`$group`, `$cond`, `$lookup`, `$unwind`, `$project`) to compute placement rate, branch-wise stats, and top drives in the database engine rather than in JS memory.
- **Multer File Upload Pipeline:** `backend/src/middlewares/upload.js` uses `multer.diskStorage` to organize files under `uploads/resumes` and `uploads/jds`, enforces `.pdf` extension + `application/pdf` MIME type via `fileFilter`, and caps file size at `2MB`.
- **JWT Authentication & RBAC:** `protect` verifies the `Authorization: Bearer <token>` header using `jsonwebtoken` and attaches `req.user`. `authorize('admin')` or `authorize('student')` enforces role-based access control.

---

## 2. Live End-to-End Demo Script (10 Marks)

1. **Show Project Structure & Nodemon:** Start backend with `npm run dev` (show `nodemon` watching `src/` while ignoring `uploads/`).
2. **Health Check & Postman:** Hit `GET /api/v1/health` in Postman to show MongoDB `connected` status.
3. **Student Flow in React (`http://localhost:5173`):**
   - Log in as **Aarav (`aarav@campus.edu`)** or register a new student.
   - Open **Profile**, update CGPA/skills, and **upload a PDF resume** (demonstrate Multer rejecting a `.txt` file vs accepting `.pdf`).
   - Open **Drives**, toggle **Eligible for me only**, view the attached JD PDF, and **Apply** to an open drive.
   - Open **My Applications** to view status & scheduled interview details.
4. **TPO Admin Flow:**
   - Log in as **TPO Admin (`tpo@campus.edu`)**.
   - Open **TPO Analytics** to show live MongoDB aggregation metrics.
   - Open **Drives**, create a new drive with a JD PDF attachment, open **Applicants** on a drive, view a student's uploaded resume PDF, and update status to **Interview Scheduled** or **Selected** (show that selecting a student automatically marks `isPlaced: true`).
5. **Security & Edge Cases in Postman:**
   - Hit `/auth/me` without token -> `401 Unauthorized`.
   - Student hits `/analytics/overview` -> `403 Forbidden`.
   - Hit `/drives/invalid-id` -> `400 Bad Request` (`express-validator` / `CastError`).
   - Apply twice to the same drive -> `409 Conflict`.

---

## 3. Design Decisions & Trade-offs (5 Marks)

- **Disk Storage vs GridFS/Cloud (S3):** Chose `multer.diskStorage` with `uploads/` volume mounting in Docker for simplicity, fast local streaming via `res.sendFile`, and zero external cloud credentials needed during viva. In multi-instance production, this swaps cleanly to S3/GCS via a storage adapter.
- **Resume Snapshot on Application:** `Application.resumeSnapshot` stores the file metadata at the time of application so future profile edits do not overwrite historical application context.
- **Validation Layering:** Combined `express-validator` (fast request-boundary rejection before DB queries, cleaning up Multer files on failure) with Mongoose schema constraints (database-level integrity).
- **Rate Limiting:** Applied `express-rate-limit` specifically on `/api/v1/auth` to mitigate brute-force login attempts without throttling normal drive browsing.

---

## 4. Common Viva Questions

1. **Why use `select: false` on `password` in `User.js`?**
   So queries like `User.find()` never leak password hashes; login explicitly opts in with `.select('+password')`.
2. **What happens if a user uploads a valid PDF, but another body field fails validation?**
   Our `validate.js` and `errorHandler.js` middleware inspect `req.file?.path` and call `safeDeleteFile()` so orphan files never accumulate on disk.
3. **Why use `bcryptjs` instead of storing plain text or SHA-256?**
   `bcrypt` incorporates per-password random salts and an adaptive work factor (`10` rounds), defending against rainbow tables and GPU brute-force attacks.
4. **How do you prevent a student from applying to a drive twice under concurrent requests?**
   Both an application-level duplicate check and a MongoDB compound unique index `{ drive: 1, student: 1 }` which triggers error code `11000` (mapped to `409 Conflict`).
