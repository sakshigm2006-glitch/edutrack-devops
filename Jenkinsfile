pipeline {
    agent any

    environment {
        PROJECT_NAME   = 'EduTrack LMS'
        DOCKERHUB_USER = 'sakshigm2006'
        FRONTEND_IMAGE = "${DOCKERHUB_USER}/edutrack-frontend"
        BACKEND_IMAGE  = "${DOCKERHUB_USER}/edutrack-backend"
        IMAGE_TAG      = "v${BUILD_NUMBER}"
    }

    stages {
        stage('Slack Notify: Pipeline Started') {
            steps {
                script {
                    notifySlack('STARTED', "Pipeline #${env.BUILD_NUMBER} started for ${env.PROJECT_NAME}.\nBuild URL: ${env.BUILD_URL}")
                }
            }
        }

        stage('GitHub Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Backend Dependencies & Tests') {
            steps {
                sh '''
                    docker run --rm --volumes-from jenkins \
                    -w "${WORKSPACE}/backend" \
                    -e TEST_MONGO_URI="mongodb://host.docker.internal:27017/edutrack_jest_test" \
                    node:22-alpine \
                    sh -c "npm ci && npm test"
                '''
            }
        }

        stage('Frontend Dependencies, Tests & Build') {
            steps {
                sh '''
                    docker run --rm --volumes-from jenkins -w "${WORKSPACE}/frontend" node:22-alpine \
                    sh -c "npm ci && npm test && npm run build"
                '''
            }
        }

        stage('SonarQube Code Analysis') {
            steps {
                withCredentials([string(credentialsId: 'sonarqube-token', variable: 'SONAR_TOKEN')]) {
                    sh '''
                        docker run --rm --volumes-from jenkins \
                        -w "${WORKSPACE}" \
                        -e SONAR_HOST_URL="http://host.docker.internal:9000" \
                        -e SONAR_TOKEN="${SONAR_TOKEN}" \
                        sonarsource/sonar-scanner-cli:latest
                    '''
                }
            }
        }

        stage('Docker Image Creation') {
            steps {
                sh """
                    docker build -t ${BACKEND_IMAGE}:${IMAGE_TAG} -t ${BACKEND_IMAGE}:latest ./backend
                    docker build -t ${FRONTEND_IMAGE}:${IMAGE_TAG} -t ${FRONTEND_IMAGE}:latest ./frontend
                """
            }
        }

        stage('Docker Hub Authentication & Push') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub-credentials', usernameVariable: 'DH_USER', passwordVariable: 'DH_PASS')]) {
                    sh """
                        echo "\${DH_PASS}" | docker login -u "\${DH_USER}" --password-stdin
                        docker push ${BACKEND_IMAGE}:${IMAGE_TAG}
                        docker push ${BACKEND_IMAGE}:latest
                        docker push ${FRONTEND_IMAGE}:${IMAGE_TAG}
                        docker push ${FRONTEND_IMAGE}:latest
                        docker logout
                    """
                }
                script {
                    notifySlack('DOCKER_PUSHED', "Docker images pushed for ${env.PROJECT_NAME} (${env.IMAGE_TAG} and latest).\nBuild #${env.BUILD_NUMBER}: ${env.BUILD_URL}")
                }
            }
        }

        stage('Kubernetes Deployment & Verification') {
            steps {
                withCredentials([file(credentialsId: 'kubeconfig-file', variable: 'KUBECONFIG_FILE')]) {
                    sh """
                        docker run --rm --volumes-from jenkins \
                        -w "${WORKSPACE}" \
                        -e KUBECONFIG=/tmp/k8s.cfg \
                        alpine/k8s:1.31.1 sh -c "
                            sed 's/127.0.0.1/host.docker.internal/g' '${KUBECONFIG_FILE}' > /tmp/k8s.cfg && \
                            kubectl --tls-server-name=kubernetes apply -f k8s/namespace.yaml && \
                            kubectl --tls-server-name=kubernetes apply -f k8s/configmap.yaml -f k8s/mongo-pvc.yaml -f k8s/mongo-deployment.yaml && \
                            kubectl --tls-server-name=kubernetes apply -f k8s/backend-deployment.yaml -f k8s/frontend-deployment.yaml && \
                            kubectl --tls-server-name=kubernetes set image deployment/edutrack-backend backend=${BACKEND_IMAGE}:${IMAGE_TAG} -n edutrack && \
                            kubectl --tls-server-name=kubernetes set image deployment/edutrack-frontend frontend=${FRONTEND_IMAGE}:${IMAGE_TAG} -n edutrack && \
                            kubectl --tls-server-name=kubernetes rollout status deployment/edutrack-backend -n edutrack --timeout=120s && \
                            kubectl --tls-server-name=kubernetes rollout status deployment/edutrack-frontend -n edutrack --timeout=120s && \
                            kubectl --tls-server-name=kubernetes get pods,svc -n edutrack
                        "
                        curl -sf http://host.docker.internal:3000/api/health
                    """
                }
                script {
                    notifySlack('K8S_DEPLOYED', "Kubernetes deployment verified for ${env.PROJECT_NAME} (${env.IMAGE_TAG}).\nLive URL: http://localhost:3000\nBuild #${env.BUILD_NUMBER}: ${env.BUILD_URL}")
                }
            }
        }
    }

    post {
        success {
            script {
                notifySlack('SUCCESS', "Build #${env.BUILD_NUMBER} SUCCEEDED for EduTrack LMS! Updated website is live at http://localhost:3000.\nBuild URL: ${env.BUILD_URL}")
            }
        }
        failure {
            script {
                notifySlack('FAILURE', "Build #${env.BUILD_NUMBER} FAILED for EduTrack LMS. Check Jenkins console logs.\nBuild URL: ${env.BUILD_URL}")
            }
        }
    }
}

def notifySlack(String status, String messageText) {
    withCredentials([string(credentialsId: 'slack-webhook-url', variable: 'SLACK_WEBHOOK')]) {
        def safeMsg = messageText.replace('"', '\\"').replace('\n', '\\n')
        writeFile file: '.slack-payload.json', text: "{\"text\":\"*[EduTrack CI/CD] ${status}*\\n${safeMsg}\"}"
        sh 'curl -s -X POST -H "Content-type: application/json" --data @.slack-payload.json "$SLACK_WEBHOOK" && rm -f .slack-payload.json || true'
    }
}
