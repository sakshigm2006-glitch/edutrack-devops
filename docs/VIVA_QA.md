# EduTrack – Presentation Summary & Technical Viva Q&A

## 2-Minute Presentation Script
1. **Problem:** Academic workflows (courses, attendance, assignments, grades) are often fragmented across spreadsheets and messaging apps, and manual deployments cause environment mismatches.
2. **Solution:** We built **EduTrack**, a role-based MERN LMS supporting Student, Faculty, and Admin portals, automated with a complete CI/CD pipeline.
3. **Architecture & DevOps Flow:** Code pushed from VS Code to GitHub triggers Jenkins. Jenkins runs backend/frontend tests, runs SonarQube static analysis, builds multi-stage Docker images tagged with `v${BUILD_NUMBER}` and `latest`, pushes to Docker Hub, performs a zero-downtime Kubernetes rolling update, verifies readiness probes, and sends Slack notifications.
4. **Live Demo Flow:** Open `http://localhost:3000` -> login as Student/Faculty/Admin -> create course/assignment/attendance -> grade work -> view Recharts analytics -> push a UI change to GitHub -> watch Jenkins redeploy automatically and alert Slack.

---

## Viva Questions & Answers

1. **Why use multi-stage Docker builds for the frontend and backend?**
   Multi-stage builds separate build tools (compilers, `devDependencies`, Vite bundler) from the final runtime image. The frontend builds in `node:22-alpine` and copies only static `/app/dist` files into lightweight `nginx:1.27-alpine`, shrinking image size and attack surface.

2. **How do the Frontend and Backend communicate inside Kubernetes?**
   The frontend Nginx container serves the React SPA and reverse-proxies `/api/*` and `/uploads/*` requests to `http://edutrack-backend:5001` using Kubernetes internal DNS (`ClusterIP` service). This avoids exposing backend pods directly and eliminates CORS issues.

3. **What is the difference between a Kubernetes ConfigMap and a Secret?**
   ConfigMaps store non-sensitive settings (`PORT`, `NODE_ENV`, `CLIENT_URL`), while Secrets store sensitive values (`MONGO_URI`, `JWT_SECRET`) base64-encoded and excluded from Git repositories.

4. **What are `readinessProbe` and `livenessProbe`?**
   `readinessProbe` checks `/api/health` (which verifies MongoDB connectivity) before Kubernetes sends traffic to a pod. `livenessProbe` detects wedged containers and restarts them automatically.

5. **How does Kubernetes ensure MongoDB data survives pod restarts?**
   The `edutrack-mongo` Deployment mounts a `PersistentVolumeClaim` (`edutrack-mongo-pvc`) at `/data/db`, decoupling database files from ephemeral container lifecycles.

6. **How do you prevent duplicate attendance records in MongoDB?**
   In `Attendance.js`, we defined a unique compound index `{ course: 1, student: 1, date: 1 }` and check existing records in `attendanceController.js`, returning HTTP `409 Conflict` if attendance for that date already exists.

7. **Why tag Docker images with `v${BUILD_NUMBER}` instead of relying only on `latest`?**
   Versioned tags provide immutability, traceability back to a specific Jenkins build, and easy Kubernetes rollbacks (`kubectl rollout undo`), whereas `:latest` is mutable and causes caching ambiguity.

8. **What is the difference between a GitHub Webhook and SCM Polling in Jenkins?**
   A GitHub Webhook pushes an HTTP event immediately to Jenkins when code is pushed (instant, low overhead). SCM Polling has Jenkins periodically ask GitHub for new commits (useful on localhost when GitHub cannot reach a private local Jenkins URL without a tunnel like ngrok).

9. **What does SonarQube check in this project?**
   SonarQube performs static application code analysis—detecting bugs, code smells, security hotspots, duplicated blocks, and test coverage metrics before images are built.

10. **How are credentials protected in the Jenkinsfile?**
    Sensitive credentials (Docker Hub password, SonarQube token, Slack webhook URL, kubeconfig) are stored in Jenkins Credentials Manager and injected only inside `withCredentials(...)` blocks, never committed to `Jenkinsfile` or GitHub.
