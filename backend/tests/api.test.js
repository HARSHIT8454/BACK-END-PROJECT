process.env.NODE_ENV = 'test';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/campus_placement_helper_test';
process.env.JWT_SECRET = 'integration_test_secret_key_2026';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const mongoose = require('mongoose');

const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { User } = require('../src/models/User');
const Drive = require('../src/models/Drive');
const { Application } = require('../src/models/Application');
const PrepResource = require('../src/models/PrepResource');

const samplePdfBuffer = Buffer.from('%PDF-1.4\n1 0 obj <<>> endobj\ntrailer <<>>\n%%EOF');

describe('Campus Placement Helper API Integration Suite', () => {
  let adminToken;
  let studentToken;
  let ineligibleStudentToken;
  let driveId;
  let applicationId;
  let prepId;
  const createdFilePaths = [];

  before(async () => {
    await connectDB(process.env.MONGO_URI);
    await Promise.all([
      Application.deleteMany({}),
      PrepResource.deleteMany({}),
      Drive.deleteMany({}),
      User.deleteMany({})
    ]);
  });

  after(async () => {
    for (const filePath of createdFilePaths) {
      if (filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    await mongoose.connection.dropDatabase();
    await disconnectDB();
  });

  it('GET /api/v1/health returns service ok and connected DB', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('POST /api/v1/auth/register creates admin and student accounts and hashes passwords', async () => {
    const adminRes = await request(app).post('/api/v1/auth/register').send({
      name: 'TPO Admin',
      email: 'tpo.test@campus.edu',
      password: 'Password123!',
      role: 'admin'
    });
    assert.equal(adminRes.status, 201);
    assert.ok(adminRes.body.data.token);
    assert.equal(adminRes.body.data.user.password, undefined);
    adminToken = adminRes.body.data.token;

    const studentRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Eligible Student',
      email: 'student.test@campus.edu',
      password: 'Password123!',
      role: 'student',
      rollNumber: '22CSE001',
      branch: 'CSE',
      batchYear: 2026,
      cgpa: 8.8,
      activeBacklogs: 0
    });
    assert.equal(studentRes.status, 201);
    studentToken = studentRes.body.data.token;

    const lowCgpaRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Ineligible Student',
      email: 'lowcgpa.test@campus.edu',
      password: 'Password123!',
      role: 'student',
      rollNumber: '22ME002',
      branch: 'ME',
      batchYear: 2026,
      cgpa: 5.5,
      activeBacklogs: 2
    });
    assert.equal(lowCgpaRes.status, 201);
    ineligibleStudentToken = lowCgpaRes.body.data.token;
  });

  it('POST /api/v1/auth/register rejects duplicate email with 409', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Duplicate User',
      email: 'student.test@campus.edu',
      password: 'Password123!'
    });
    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
  });

  it('GET /api/v1/auth/me enforces JWT authentication (401 without token)', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    assert.equal(res.status, 401);
  });

  it('POST /api/v1/profile/resume validates PDF via Multer and stores file', async () => {
    const badRes = await request(app)
      .post('/api/v1/profile/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('resume', Buffer.from('plain text'), {
        filename: 'notes.txt',
        contentType: 'text/plain'
      });
    assert.equal(badRes.status, 400);

    const goodRes = await request(app)
      .post('/api/v1/profile/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('resume', samplePdfBuffer, {
        filename: 'student_resume.pdf',
        contentType: 'application/pdf'
      });
    assert.equal(goodRes.status, 200);
    assert.equal(goodRes.body.data.resume.originalName, 'student_resume.pdf');

    const storedPath = path.resolve(__dirname, '../uploads/resumes', goodRes.body.data.resume.filename);
    createdFilePaths.push(storedPath);

    const downloadRes = await request(app)
      .get('/api/v1/profile/resume')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(downloadRes.status, 200);
    assert.equal(downloadRes.headers['content-type'], 'application/pdf');
  });

  it('POST /api/v1/drives enforces RBAC and supports Multer JD PDF upload', async () => {
    const forbiddenRes = await request(app)
      .post('/api/v1/drives')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        companyName: 'Unauthorized Co',
        role: 'SDE',
        location: 'Remote',
        ctcLpa: 10,
        description: 'Should be blocked by RBAC middleware.',
        deadline: new Date(Date.now() + 86400000).toISOString()
      });
    assert.equal(forbiddenRes.status, 403);

    const createRes = await request(app)
      .post('/api/v1/drives')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('companyName', 'TechOrbit')
      .field('role', 'Backend Developer')
      .field('jobType', 'Full-Time')
      .field('location', 'Bengaluru')
      .field('ctcLpa', '12.5')
      .field('description', 'Build RESTful backend services with Node, Express, and MongoDB.')
      .field('deadline', new Date(Date.now() + 7 * 86400000).toISOString())
      .field(
        'eligibility',
        JSON.stringify({
          minCgpa: 7.5,
          maxBacklogs: 0,
          allowedBranches: ['CSE', 'IT'],
          allowedBatches: [2026]
        })
      )
      .attach('jdFile', samplePdfBuffer, {
        filename: 'techorbit_jd.pdf',
        contentType: 'application/pdf'
      });

    assert.equal(createRes.status, 201);
    driveId = createRes.body.data.drive._id;
    const jdStoredPath = path.resolve(__dirname, '../uploads/jds', createRes.body.data.drive.jdFile.filename);
    createdFilePaths.push(jdStoredPath);
  });

  it('GET /api/v1/drives/invalid-id returns 400 validation error', async () => {
    const res = await request(app).get('/api/v1/drives/not-a-valid-mongo-id');
    assert.equal(res.status, 400);
  });

  it('POST /api/v1/applications enforces resume, eligibility, and prevents duplicates', async () => {
    // Upload resume for ineligible student so eligibility check is exercised
    const uploadRes = await request(app)
      .post('/api/v1/profile/resume')
      .set('Authorization', `Bearer ${ineligibleStudentToken}`)
      .attach('resume', samplePdfBuffer, {
        filename: 'low_cgpa_resume.pdf',
        contentType: 'application/pdf'
      });
    createdFilePaths.push(
      path.resolve(__dirname, '../uploads/resumes', uploadRes.body.data.resume.filename)
    );

    const ineligibleRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${ineligibleStudentToken}`)
      .send({ driveId });
    assert.equal(ineligibleRes.status, 400);
    assert.match(ineligibleRes.body.message, /eligibility/i);

    const applyRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ driveId, coverNote: 'Strong Node.js and MongoDB background.' });
    assert.equal(applyRes.status, 201);
    applicationId = applyRes.body.data.application._id;

    const dupRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ driveId });
    assert.equal(dupRes.status, 409);
  });

  it('PATCH /api/v1/applications/:id/status allows admin to select student and marks student placed', async () => {
    const res = await request(app)
      .patch(`/api/v1/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'Selected',
        adminRemarks: 'Cleared final technical and HR rounds.'
      });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.application.status, 'Selected');
    assert.equal(res.body.data.application.student.isPlaced, true);
    assert.equal(res.body.data.application.student.placedCompany, 'TechOrbit');
  });

  it('Prep Hub CRUD enforces ownership and supports upvoting', async () => {
    const createRes = await request(app)
      .post('/api/v1/prep')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'TechOrbit Backend Interview Notes',
        companyName: 'TechOrbit',
        role: 'Backend Developer',
        difficulty: 'Medium',
        roundType: 'Technical Interview',
        content: 'Covered Express middleware pipeline, JWT verification, and Multer file filters.',
        tips: ['Know HTTP status codes'],
        tags: ['Express', 'Multer']
      });
    assert.equal(createRes.status, 201);
    prepId = createRes.body.data.resource._id;

    const unauthorizedDelete = await request(app)
      .delete(`/api/v1/prep/${prepId}`)
      .set('Authorization', `Bearer ${ineligibleStudentToken}`);
    assert.equal(unauthorizedDelete.status, 403);

    const upvoteRes = await request(app)
      .post(`/api/v1/prep/${prepId}/upvote`)
      .set('Authorization', `Bearer ${ineligibleStudentToken}`);
    assert.equal(upvoteRes.status, 200);
    assert.equal(upvoteRes.body.data.upvoteCount, 1);
  });

  it('GET /api/v1/analytics/overview returns aggregated placement stats for admin only', async () => {
    const studentAttempt = await request(app)
      .get('/api/v1/analytics/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentAttempt.status, 403);

    const adminRes = await request(app)
      .get('/api/v1/analytics/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.body.data.summary.totalStudents, 2);
    assert.equal(adminRes.body.data.summary.placedStudents, 1);
    assert.equal(adminRes.body.data.summary.placementRate, 50);
  });
});
