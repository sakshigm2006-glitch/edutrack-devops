pipeline {
    agent any

    environment {
        PROJECT_NAME   = 'EduTrack LMS'
        DOCKERHUB_USER = credentials('dockerhub-username')
        FRONTEND_IMAGE = "${DOCKERHUB_USER}/edutrack-frontend"
        BACKEND_IMAGE  = "${DOCKERHUB_USER}/edutrack-backend"
        IMAGE_TAG      = "v${BUILD_NUMBER}"
        SONAR_HOST_URL = 'http://sonarqube:9000'
    }

    stages {
        stage('Slack Notify: Pipeline Started') {
            steps {
                script {
                    notifySlack('STARTED', "Pipeline *#${BUILD_NUMBER}* started for *${PROJECT_NAME}*.\nBuild URL: ${BUILD_URL}")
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
                    docker run --rm -v "${WORKSPACE}/backend:/app" -w /app node:22-alpine \
                    sh -c "npm ci && npm test"
                '''
            }
        }

        stage('Frontend Dependencies, Tests & Build') {
            steps {
                sh '''
                    docker run --rm -v "${WORKSPACE}/frontend:/app" -w /app node:22-alpine \
                    sh -c "npm ci && npm test && npm run build"
                '''
            }
        }

        stage('SonarQube Code Analysis') {
            steps {
                withCredentials([string(credentialsId: 'sonarqube-token', variable: 'SONAR_TOKEN')]) {
                    sh '''
                        docker run --rm \
                        --network host \
                        -v "${WORKSPACE}:/usr/src" \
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
                    notifySlack('DOCKER_PUSHED', "Docker images pushed for *${PROJECT_NAME}* (`${IMAGE_TAG}` & `latest`).\nBuild #${BUILD_NUMBER}: ${BUILD_URL}")
                }
            }
        }

        stage('Kubernetes Deployment & Verification') {
            steps {
                withCredentials([file(credentialsId: 'kubeconfig-file', variable: 'KUBECONFIG_FILE')]) {
                    sh """
                        docker run --rm --network host \
                        -v "\${KUBECONFIG_FILE}:/tmp/kubeconfig:ro" \
                        -v "${WORKSPACE}/k8s:/k8s:ro" \
                        -e KUBECONFIG=/tmp/kubeconfig \
                        alpine/k8s:1.31.1 sh -c "
                            kubectl apply -f /k8s/namespace.yaml && \
                            kubectl apply -f /k8s/configmap.yaml -f /k8s/mongo-pvc.yaml -f /k8s/mongo-deployment.yaml && \
                            kubectl apply -f /k8s/backend-deployment.yaml -f /k8s/frontend-deployment.yaml && \
                            kubectl set image deployment/edutrack-backend backend=${BACKEND_IMAGE}:${IMAGE_TAG} -n edutrack && \
                            kubectl set image deployment/edutrack-frontend frontend=${FRONTEND_IMAGE}:${IMAGE_TAG} -n edutrack && \
                            kubectl rollout status deployment/edutrack-backend -n edutrack --timeout=120s && \
                            kubectl rollout status deployment/edutrack-frontend -n edutrack --timeout=120s && \
                            kubectl get pods,svc -n edutrack
                        "
                    """
                }
                script {
                    notifySlack('K8S_DEPLOYED', "Kubernetes deployment verified for *${PROJECT_NAME}* (`${IMAGE_TAG}`).\nLive URL: http://localhost:3000\nBuild #${BUILD_NUMBER}: ${BUILD_URL}")
                }
            }
        }
    }

    post {
        success {
            script {
                notifySlack('SUCCESS', "Build *#${BUILD_NUMBER}* SUCCEEDED for *${PROJECT_NAME}*! Updated app is live.\nBuild URL: ${BUILD_URL}")
            }
        }
        failure {
            script {
                notifySlack('FAILURE', "Build *#${BUILD_NUMBER}* FAILED for *${PROJECT_NAME}*. Check Jenkins logs.\nBuild URL: ${BUILD_URL}")
            }
        }
    }
}

def notifySlack(String status, String details) {
    withCredentials([string(credentialsId: 'slack-webhook-url', variable: 'SLACK_WEBHOOK')]) {
        def payload = "{\"text\":\"*[EduTrack CI/CD] Status: ${status}*\\n${details}\"}"
        sh """
            curl -s -X POST -H 'Content-type: application/json' \
            --data '${payload}' "\${SLACK_WEBHOOK}" || true
        """
    }
}
