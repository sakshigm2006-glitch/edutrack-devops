# Moving & Running EduTrack on a Windows Laptop (From Scratch)

Because EduTrack runs inside Linux Docker containers and Kubernetes, you do **not** need to manually install Node.js, MongoDB, Java, Jenkins, or SonarQube directly on Windows. Everything in `Jenkinsfile` works identically through **Docker Desktop with WSL 2**.

---

## Step 1: Install 3 Prerequisites on Windows
1. **Git for Windows:** `https://git-scm.com/download/win`
2. **VS Code:** `https://code.visualstudio.com/`
3. **Docker Desktop for Windows:** `https://www.docker.com/products/docker-desktop/`
   - During setup, keep **Use WSL 2 instead of Hyper-V** checked.
   - Open Docker Desktop -> **Settings (gear icon) -> Kubernetes** -> check **Enable Kubernetes** -> click **Apply & Restart**.

---

## Step 2: Clone the Project in VS Code
Open PowerShell or VS Code Terminal and run:
```powershell
git clone https://github.com/sakshigm2006-glitch/edutrack-devops.git
cd edutrack-devops
```

---

## Step 3: Start Jenkins, SonarQube & MongoDB in One Command
Run this inside the `edutrack-devops` folder:
```powershell
docker compose -f devops/docker-compose.tools.yml up -d --build
```
Wait ~1-2 minutes for all containers to boot, then verify:
- **Jenkins:** `http://localhost:8080`
- **SonarQube:** `http://localhost:9000` (default login: `admin` / `admin`)

To get the initial Jenkins unlock password on Windows:
```powershell
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```
Install **Suggested Plugins** when prompted.

---

## Step 4: Create the Kubernetes Secret & Deploy EduTrack
In PowerShell inside `edutrack-devops`:
```powershell
kubectl apply -f k8s/namespace.yaml
kubectl create secret generic edutrack-secret -n edutrack `
  --from-literal=MONGO_URI=mongodb://edutrack-mongo:27017/edutrack `
  --from-literal=JWT_SECRET=edutrack_k8s_jwt_secret_2026
kubectl apply -f k8s/configmap.yaml -f k8s/mongo-pvc.yaml -f k8s/mongo-deployment.yaml -f k8s/backend-deployment.yaml -f k8s/frontend-deployment.yaml
kubectl rollout status deployment/edutrack-backend -n edutrack
kubectl exec deployment/edutrack-backend -n edutrack -- node src/seed/seedData.js
```
Open **`http://localhost:3000`** in your Windows browser—EduTrack is live!

---

## Step 5: Connect SonarQube, Docker Hub, Kubernetes & Slack in Jenkins
1. **SonarQube (`http://localhost:9000`):** Create project `EduTrack-LMS` -> **Locally** -> **Generate** token (`sqp_...`).
2. **Jenkins Credentials (`http://localhost:8080/manage/credentials`):** Add these 4 credentials with exact IDs:
   - `dockerhub-credentials` (Username with password -> Docker Hub username & PAT)
   - `sonarqube-token` (Secret text -> `sqp_...`)
   - `slack-webhook-url` (Secret text -> `https://hooks.slack.com/services/...`)
   - `kubeconfig-file` (Secret file -> `C:\Users\<YourWindowsUser>\.kube\config`)
3. **Create Pipeline Job (`EduTrack-LMS`):**
   - **Poll SCM** schedule: `* * * * *`
   - **Pipeline script from SCM** -> Git -> `https://github.com/sakshigm2006-glitch/edutrack-devops.git` -> branch `*/main` -> Script Path `Jenkinsfile`
   - Click **Save** and **Build Now**!

---

## Quick Alternative: Just Run the App Without Jenkins/SonarQube
If you only want to demo the EduTrack website on Windows (no CI/CD pipeline needed):
1. Install Docker Desktop + enable Kubernetes.
2. Clone the repo (`Step 2`), build local Windows `amd64` images once (since the Mac M4 images on Docker Hub are `arm64`):
   ```powershell
   docker build -t sakshigm2006/edutrack-backend:v1.0.0 ./backend
   docker build -t sakshigm2006/edutrack-frontend:v1.0.0 ./frontend
   ```
3. Run `Step 4` above (making sure `k8s/backend-deployment.yaml` and `k8s/frontend-deployment.yaml` have `imagePullPolicy: IfNotPresent` or `:v1.0.0`) and open `http://localhost:3000`!
*(If you run Jenkins `Step 5`, Jenkins automatically builds and pushes native Windows `amd64` images for you!)*
