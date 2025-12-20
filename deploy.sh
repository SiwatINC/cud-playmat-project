#!/bin/bash

###############################################################################
# Manual deployment script for PlaymatProject
# Deploys Docker containers to remote server via SSH
###############################################################################

set -e  # Exit on error

# Load environment variables from .env if it exists
if [ -f .env ]; then
  export $(cat .env | grep -v '^#' | xargs)
fi

# Configuration from environment variables
DEPLOY_HOST="${DEPLOY_HOST:-}"
DEPLOY_USER="${DEPLOY_USER:-}"
DOCKER_REGISTRY="${DOCKER_REGISTRY:-ghcr.io/siwatinc}"
IMAGE_TAG="${IMAGE_TAG:-latest}"
PROJECT_DIR="${PROJECT_DIR:-/opt/playmat}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Validate required environment variables
if [ -z "$DEPLOY_HOST" ]; then
  echo -e "${RED}❌ Error: DEPLOY_HOST environment variable is required${NC}"
  echo "Set it in .env file or export DEPLOY_HOST=your-server-ip"
  exit 1
fi

if [ -z "$DEPLOY_USER" ]; then
  echo -e "${RED}❌ Error: DEPLOY_USER environment variable is required${NC}"
  echo "Set it in .env file or export DEPLOY_USER=your-username"
  exit 1
fi

SSH_TARGET="${DEPLOY_USER}@${DEPLOY_HOST}"

echo -e "${BLUE}🚀 Starting deployment...${NC}"
echo -e "${BLUE}📦 Target: ${SSH_TARGET}${NC}"
echo -e "${BLUE}🏷️  Image tag: ${IMAGE_TAG}${NC}"
echo -e "${BLUE}📁 Project directory: ${PROJECT_DIR}${NC}"
echo ""

# Test SSH connection
echo -e "${YELLOW}🔐 Testing SSH connection...${NC}"
if ssh -o ConnectTimeout=10 ${SSH_TARGET} "echo 'SSH connection successful'" > /dev/null 2>&1; then
  echo -e "${GREEN}✅ SSH connection verified${NC}"
else
  echo -e "${RED}❌ SSH connection failed${NC}"
  exit 1
fi
echo ""

# Create project directory if it doesn't exist
echo -e "${YELLOW}📁 Setting up project directory...${NC}"
ssh ${SSH_TARGET} "mkdir -p ${PROJECT_DIR}"
echo -e "${GREEN}✅ Project directory ready${NC}"
echo ""

# Copy production docker-compose file to server
echo -e "${YELLOW}📋 Copying docker-compose.prod.yml to server...${NC}"
scp docker-compose.prod.yml ${SSH_TARGET}:${PROJECT_DIR}/docker-compose.yml
echo -e "${GREEN}✅ docker-compose.yml copied${NC}"
echo ""

# Pull latest Docker image
echo -e "${YELLOW}📥 Pulling latest Docker image...${NC}"
ssh ${SSH_TARGET} "docker pull ${DOCKER_REGISTRY}/playmat-server:${IMAGE_TAG}"
echo -e "${GREEN}✅ Docker image pulled${NC}"
echo ""

# Stop existing containers
echo -e "${YELLOW}⏸️  Stopping existing containers...${NC}"
ssh ${SSH_TARGET} "cd ${PROJECT_DIR} && docker compose down"
echo -e "${GREEN}✅ Containers stopped${NC}"
echo ""

# Start containers with new image
echo -e "${YELLOW}▶️  Starting containers...${NC}"
ssh ${SSH_TARGET} "cd ${PROJECT_DIR} && docker compose up -d"
echo -e "${GREEN}✅ Containers started${NC}"
echo ""

# Show container status
echo -e "${BLUE}📊 Container status:${NC}"
ssh ${SSH_TARGET} "cd ${PROJECT_DIR} && docker compose ps"
echo ""

# Show logs (last 20 lines)
echo -e "${BLUE}📝 Recent logs:${NC}"
ssh ${SSH_TARGET} "cd ${PROJECT_DIR} && docker compose logs --tail=20"
echo ""

echo -e "${GREEN}✅ Deployment completed successfully!${NC}"
echo -e "${GREEN}🌐 Services should be available at http://${DEPLOY_HOST}:3000${NC}"
