# EduTrack – Learning Management System with Automated CI/CD Pipeline

## 1. Abstract
EduTrack is a full-stack Learning Management System (LMS) built on the MERN stack (MongoDB, Express.js, React + Vite, Node.js) with role-based access control for **Students**, **Faculty**, and **Administrators**. To eliminate manual build, testing, and deployment errors, EduTrack is integrated with an end-to-end automated DevOps pipeline orchestrated by **Jenkins**, validated by **Jest**, **Vitest**, and **SonarQube**, containerized with **Docker**, distributed via **Docker Hub**, deployed on **Kubernetes** with persistent storage and health probes, and monitored through **Slack** notifications.

## 2. System Requirements
- **Hardware:** Apple Silicon MacBook M4 (`arm64`), 8+ GB RAM, 20 GB free storage
- **Application Stack:** React 18, Vite 6, Tailwind CSS 4, Recharts, Axios, Node.js, Express, Mongoose, MongoDB 7, JWT, bcryptjs
- **DevOps Stack:** Git & GitHub, Docker Desktop, Docker Hub, Kubernetes (`kubectl`), Jenkins LTS, SonarQube, Postman, Slack

## 3. Architecture
```
Developer (VS Code on MacBook M4)
   │  git push origin main
   ▼
GitHub Repository ──(Webhook / SCM Poll)──▶ Jenkins Pipeline
                                              ├── 1. Checkout & Install (Node 22)
                                              ├── 2. Jest & Vitest Automated Tests
                                              ├── 3. SonarQube Static Analysis
                                              ├── 4. Multi-Stage Docker Build
                                              ├── 5. Push Versioned Images to Docker Hub
                                              ├── 6. Kubernetes Rollout & Probe Verification
                                              └── 7. Slack Notifications (Start/Push/Deploy/Status)
```

## 4. Database Schema Design
- **Users:** `name`, `email` (unique), `password` (bcrypt hashed), `role` (`student | faculty | admin`), `department`, `enrollmentId`, `isActive`
- **Courses:** `code` (unique), `title`, `description`, `semester`, `credits`, `faculty` (ref `User`), `students` (`[ref User]`), `materials`
- **Assignments:** `course` (ref `Course`), `createdBy` (ref `User`), `title`, `description`, `deadline`, `maxMarks`
- **Submissions:** `assignment`, `course`, `student`, `textResponse`, `filePath`, `status` (`submitted | evaluated`), `marks`, `feedback` — unique index `(assignment, student)`
- **Attendance:** `course`, `student`, `date` (`YYYY-MM-DD`), `status` (`present | absent | late`), `markedBy` — unique index `(course, student, date)`
- **Notifications:** `user`, `title`, `message`, `type`, `isRead`

## 5. Kubernetes Architecture
- **Namespace:** `edutrack`
- **ConfigMap (`edutrack-config`):** Non-sensitive runtime configuration (`PORT`, `NODE_ENV`, `CLIENT_URL`)
- **Secret (`edutrack-secret`):** Sensitive credentials (`MONGO_URI`, `JWT_SECRET`)
- **Storage:** `edutrack-mongo-pvc` (`1Gi`) and `edutrack-uploads-pvc` (`500Mi`)
- **Workloads:** `edutrack-mongo` (1 replica), `edutrack-backend` (2 replicas, `RollingUpdate`, `/api/health` probes), `edutrack-frontend` (2 replicas, Nginx reverse proxy on `http://localhost:3000`)

## 6. Conclusion
EduTrack demonstrates how full-stack engineering and DevOps automation work together: every code change pushed to GitHub is automatically tested, quality-checked in SonarQube, packaged into versioned Docker containers, rolled out zero-downtime to Kubernetes, and reported in Slack.
