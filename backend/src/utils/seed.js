const fs = require('fs');
const path = require('path');
const { connectDB, disconnectDB } = require('../config/db');
const env = require('../config/env');
const { User } = require('../models/User');
const Drive = require('../models/Drive');
const { Application } = require('../models/Application');
const PrepResource = require('../models/PrepResource');
const { ensureDirExists } = require('./fileHelper');

const createSamplePdf = (filePath, titleText) => {
  const minimalPdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 68 >> stream
BT /F1 18 Tf 72 700 Td (${titleText}) Tj ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000359 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
429
%%EOF`;
  fs.writeFileSync(filePath, minimalPdf, 'utf8');
};

const seedDatabase = async () => {
  await connectDB();

  console.log('[Seed] Clearing existing collections...');
  await Promise.all([
    Application.deleteMany({}),
    PrepResource.deleteMany({}),
    Drive.deleteMany({}),
    User.deleteMany({})
  ]);

  const resumesDir = path.join(env.uploadRoot, 'resumes');
  const jdsDir = path.join(env.uploadRoot, 'jds');
  ensureDirExists(resumesDir);
  ensureDirExists(jdsDir);

  const aaravResumePath = path.join(resumesDir, 'seed-aarav-resume.pdf');
  const priyaResumePath = path.join(resumesDir, 'seed-priya-resume.pdf');
  const jdPath = path.join(jdsDir, 'seed-cloudscale-jd.pdf');

  createSamplePdf(aaravResumePath, 'Aarav Sharma - BTech CSE Resume');
  createSamplePdf(priyaResumePath, 'Priya Nair - BTech IT Resume');
  createSamplePdf(jdPath, 'CloudScale Systems - SDE-1 Job Description');

  const admin = await User.create({
    name: 'Dr. Kavita Rao (TPO)',
    email: 'tpo@campus.edu',
    password: 'Password123!',
    role: 'admin',
    branch: 'CSE',
    phone: '9876500001'
  });

  const [student1, student2, student3] = await User.create([
    {
      name: 'Aarav Sharma',
      email: 'aarav@campus.edu',
      password: 'Password123!',
      role: 'student',
      rollNumber: '22CSE104',
      branch: 'CSE',
      batchYear: 2026,
      cgpa: 8.75,
      activeBacklogs: 0,
      phone: '9876543210',
      skills: ['Node.js', 'Express', 'MongoDB', 'React', 'Docker'],
      linkedinUrl: 'https://linkedin.com/in/aarav-sharma',
      githubUrl: 'https://github.com/aarav-sharma',
      resume: {
        filename: 'seed-aarav-resume.pdf',
        originalName: 'Aarav_Sharma_Resume.pdf',
        mimeType: 'application/pdf',
        size: fs.statSync(aaravResumePath).size,
        path: aaravResumePath,
        uploadedAt: new Date()
      }
    },
    {
      name: 'Priya Nair',
      email: 'priya@campus.edu',
      password: 'Password123!',
      role: 'student',
      rollNumber: '22IT032',
      branch: 'IT',
      batchYear: 2026,
      cgpa: 9.15,
      activeBacklogs: 0,
      phone: '9876543211',
      skills: ['Java', 'Spring Boot', 'React', 'SQL', 'AWS'],
      isPlaced: true,
      placedCompany: 'FinEdge Technologies',
      resume: {
        filename: 'seed-priya-resume.pdf',
        originalName: 'Priya_Nair_Resume.pdf',
        mimeType: 'application/pdf',
        size: fs.statSync(priyaResumePath).size,
        path: priyaResumePath,
        uploadedAt: new Date()
      }
    },
    {
      name: 'Rohan Verma',
      email: 'rohan@campus.edu',
      password: 'Password123!',
      role: 'student',
      rollNumber: '22ECE078',
      branch: 'ECE',
      batchYear: 2026,
      cgpa: 6.4,
      activeBacklogs: 1,
      phone: '9876543212',
      skills: ['C++', 'Embedded C', 'Python']
    }
  ]);

  const futureDate = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const drives = await Drive.create([
    {
      companyName: 'CloudScale Systems',
      role: 'Software Development Engineer - Backend',
      jobType: 'Full-Time',
      location: 'Bengaluru (Hybrid)',
      ctcLpa: 14.5,
      description:
        'Build high-throughput distributed APIs using Node.js, MongoDB, and Kubernetes. Ideal for final year students strong in backend architecture.',
      eligibility: {
        minCgpa: 7.5,
        maxBacklogs: 0,
        allowedBranches: ['CSE', 'IT', 'AIDS'],
        allowedBatches: [2026]
      },
      selectionRounds: ['Online Coding Test', 'Backend Technical Round', 'System Design & HR'],
      deadline: futureDate(14),
      driveDate: futureDate(18),
      status: 'open',
      jdFile: {
        filename: 'seed-cloudscale-jd.pdf',
        originalName: 'CloudScale_SDE1_JD.pdf',
        mimeType: 'application/pdf',
        size: fs.statSync(jdPath).size,
        path: jdPath,
        uploadedAt: new Date()
      },
      createdBy: admin._id
    },
    {
      companyName: 'FinEdge Technologies',
      role: 'Full Stack Developer Intern',
      jobType: 'Internship + PPO',
      location: 'Hyderabad',
      ctcLpa: 11.0,
      stipendPerMonth: 45000,
      description:
        '6-month internship working on modern React dashboards and Express/MongoDB microservices with pre-placement offer conversion.',
      eligibility: {
        minCgpa: 7.0,
        maxBacklogs: 0,
        allowedBranches: ['CSE', 'IT', 'ECE', 'AIDS'],
        allowedBatches: [2026]
      },
      selectionRounds: ['Resume Shortlisting', 'Take-Home Assignment', 'Technical Interview'],
      deadline: futureDate(10),
      driveDate: futureDate(13),
      status: 'open',
      createdBy: admin._id
    },
    {
      companyName: 'AeroCore Robotics',
      role: 'Graduate Embedded Engineer',
      jobType: 'Full-Time',
      location: 'Pune',
      ctcLpa: 8.5,
      description:
        'Design firmware and telemetry pipelines for autonomous industrial inspection drones.',
      eligibility: {
        minCgpa: 6.0,
        maxBacklogs: 1,
        allowedBranches: ['ECE', 'EEE', 'CSE'],
        allowedBatches: [2026]
      },
      selectionRounds: ['Aptitude & Core Test', 'Technical Interview', 'HR Discussion'],
      deadline: futureDate(20),
      driveDate: futureDate(25),
      status: 'open',
      createdBy: admin._id
    }
  ]);

  await Application.create([
    {
      drive: drives[1]._id,
      student: student2._id,
      status: 'Selected',
      coverNote: 'Built multiple MERN stack projects and solved 400+ DSA problems.',
      resumeSnapshot: {
        filename: student2.resume.filename,
        originalName: student2.resume.originalName,
        path: student2.resume.path
      },
      adminRemarks: 'Strong system design and React knowledge. Offer rolled out.',
      statusHistory: [
        { status: 'Applied', updatedAt: futureDate(-5), note: 'Application submitted' },
        { status: 'Shortlisted', updatedAt: futureDate(-3), note: 'Cleared assignment round' },
        { status: 'Selected', updatedAt: futureDate(-1), note: 'Final HR cleared' }
      ]
    },
    {
      drive: drives[0]._id,
      student: student1._id,
      status: 'Interview Scheduled',
      coverNote: 'Experienced in Node.js, Express, Multer, and MongoDB aggregation pipelines.',
      resumeSnapshot: {
        filename: student1.resume.filename,
        originalName: student1.resume.originalName,
        path: student1.resume.path
      },
      interviewSchedule: {
        roundName: 'Backend Technical Round 1',
        dateTime: futureDate(3),
        venueOrLink: 'https://meet.google.com/campus-sde-round1',
        notes: 'Be ready to discuss REST APIs, JWT auth, and MongoDB indexing.'
      },
      adminRemarks: 'Shortlisted after OA score of 92%.',
      statusHistory: [
        { status: 'Applied', updatedAt: futureDate(-4), note: 'Application submitted' },
        { status: 'Shortlisted', updatedAt: futureDate(-2), note: 'Cleared OA' },
        { status: 'Interview Scheduled', updatedAt: new Date(), note: 'Round 1 scheduled' }
      ]
    }
  ]);

  await PrepResource.create([
    {
      title: 'CloudScale Backend OA & System Design Experience',
      companyName: 'CloudScale Systems',
      role: 'SDE - Backend',
      difficulty: 'Medium',
      roundType: 'Complete Experience',
      content:
        'Round 1 had 2 DSA questions (Sliding Window & Graph BFS) plus 10 MCQs on DBMS indexing, OS threads, and HTTP status codes. Round 2 focused heavily on designing a rate limiter and explaining JWT vs session auth.',
      tips: [
        'Revise MongoDB compound indexes and aggregation pipeline stages',
        'Practice explaining Express middleware execution order and error handling',
        'Keep projects ready to demo live on GitHub'
      ],
      tags: ['Node.js', 'MongoDB', 'DSA', 'System Design'],
      upvotes: [student1._id, student2._id],
      author: student2._id
    },
    {
      title: 'FinEdge Full Stack Take-Home & Interview Notes',
      companyName: 'FinEdge Technologies',
      role: 'Full Stack Intern',
      difficulty: 'Easy',
      roundType: 'Technical Interview',
      content:
        'They gave a 48-hour assignment to build a REST API with file upload using Multer and a React dashboard. In the interview, they asked about CORS, bcrypt salt rounds, and handling Multer file size limits.',
      tips: [
        'Always validate MIME types and file extensions on the backend',
        'Use centralized Express error handling instead of repetitive try/catch blocks'
      ],
      tags: ['React', 'Express', 'Multer', 'REST API'],
      upvotes: [student1._id],
      author: student1._id
    }
  ]);

  console.log('[Seed] Database seeded successfully!');
  console.log('--- Demo Credentials ---');
  console.log('TPO Admin : tpo@campus.edu   | Password123!');
  console.log('Student 1 : aarav@campus.edu | Password123!');
  console.log('Student 2 : priya@campus.edu | Password123!');
  console.log('Student 3 : rohan@campus.edu | Password123!');

  await disconnectDB();
};

seedDatabase().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
