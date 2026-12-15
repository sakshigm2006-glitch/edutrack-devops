# EduTrack – Learning Management System with End-to-End DevOps Automation

EduTrack is a full-stack **Learning Management System (LMS)** built with the MERN stack (**MongoDB, Express.js, React + Vite, Node.js**) and automated with **Docker, Kubernetes, Jenkins, SonarQube, Docker Hub, GitHub, Postman, and Slack**.

## Key Features
- **Role-Based Access Control (RBAC):** Student, Faculty, and Administrator portals secured with JWT & `bcryptjs`.
- **Course Management:** Create/edit/delete courses, assign faculty, enroll students, search/filter courses, and publish course materials.
- **Assignment Lifecycle:** Publish assignments with deadlines & max marks, upload files/text submissions with deadline enforcement, and evaluate with marks & feedback.
- **Attendance Tracking:** Course-wise date-based attendance marking with duplicate prevention `(course, student, date)` and history reports.
- **Analytics & Progress:** Role dashboards and course-wise academic progress charts powered by **Recharts**.
- **Notifications:** In-app notifications for enrollments, assignments, grades, and absences.

## Project Structure
- `backend/` — Express REST API, Mongoose models, JWT/RBAC middleware, Jest + Supertest integration tests, `Dockerfile`
- `frontend/` — React + Vite + Tailwind CSS + Recharts SaaS UI, Vitest tests, Nginx reverse-proxy config, multi-stage `Dockerfile`
- `k8s/` — Kubernetes Namespace, ConfigMap, Secret template, PVCs, MongoDB/Backend/Frontend Deployments & Services
- `postman/` — `EduTrack.postman_collection.json`
- `docs/` — Project report, architecture details, and viva Q&A
- `Jenkinsfile` — Automated CI/CD pipeline (Test -> SonarQube -> Docker Build/Push -> Kubernetes Rollout -> Slack Alerts)
- `sonar-project.properties` — SonarQube static analysis configuration

## Quick Local Run (Development)
1. Start MongoDB (`docker run -d -p 27017:27017 --name edutrack-mongo mongo:7`).
2. Backend: `cd backend && cp .env.example .env && npm install && npm run seed && npm run dev`
3. Frontend: `cd frontend && npm install && npm run dev`
4. Open `http://localhost:5173` (Demo password for all seeded users: `Password123!`):
   - Admin: `admin@edutrack.edu`
   - Faculty: `faculty@edutrack.edu`
   - Student: `student@edutrack.edu`

## Kubernetes Local Access
- Live Application URL: `http://localhost:3000`
- Health endpoint: `http://localhost:3000/api/health`
