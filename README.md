# LeetCode Microservices

A TypeScript microservices project for managing programming problems and processing code submissions. The repository contains three independently runnable Express services:

| Service | Port | Responsibility |
| --- | ---: | --- |
| Problem Service | `3000` | Manages problem definitions and test cases in MongoDB |
| Submission Service | `3001` | Persists submissions and dispatches evaluation jobs |
| Evaluation Service | `3003` | Runs BullMQ workers and prepares Docker-based code execution |

> **Project status:** the core Problem Service API is implemented. Submission persistence and queue integration are implemented in source, but their HTTP routes are not yet mounted. The Evaluation Service is currently a worker skeleton and does not execute submitted code end to end.

## Architecture

```mermaid
flowchart LR
    User[Client] -->|REST API| Problem[Problem Service]
    User -->|Submission API - in progress| Submission[Submission Service]

    Problem -->|MongoDB| ProblemDB[(Problems)]
    Submission -->|Validate problem| Problem
    Submission -->|MongoDB| SubmissionDB[(Submissions)]
    Submission -->|BullMQ job| Redis[(Redis)]
    Redis -->|Consumer| Evaluation[Evaluation Service]
    Evaluation -->|Dockerode| Docker[(Docker Containers)]
```

## Tech Stack

- Node.js
- Express 5
- TypeScript
- MongoDB and Mongoose
- Redis
- BullMQ
- Dockerode and Docker
- Zod
- Axios
- Winston

## Repository Structure

```text
leetcode-microservices/
├── services/
│   ├── ProblemService/
│   │   └── src/
│   │       ├── config/
│   │       ├── controllers/
│   │       ├── dtos/
│   │       ├── helpers/
│   │       ├── middlewares/
│   │       ├── models/
│   │       ├── repositories/
│   │       ├── routers/
│   │       ├── services/
│   │       └── validators/
│   ├── SubmissionService/
│   │   └── src/
│   │       ├── apis/
│   │       ├── config/
│   │       ├── controllers/
│   │       ├── models/
│   │       ├── producers/
│   │       ├── queues/
│   │       ├── repositories/
│   │       └── services/
│   └── EvaluationService/
│       └── src/
│           ├── config/
│           ├── consumers/
│           ├── containers/
│           ├── queues/
│           └── utils/
└── README.md
```

## Prerequisites

- Node.js 20 or later
- npm
- MongoDB
- Redis
- Docker Desktop or Docker Engine
- Docker daemon access

Docker access is required only when starting the Evaluation Service.

## Installation

Install dependencies separately in each service:

```powershell
Set-Location F:\leetcode-microservices\services\ProblemService
npm install

Set-Location ..\SubmissionService
npm install

Set-Location ..\EvaluationService
npm install

Set-Location ..\..
```

## Environment Variables

Create a `.env` file in the directory of each service you run.

### Problem Service

| Variable | Required | Default |
| --- | --- | --- |
| `PORT` | No | `3001` in source; use `3000` for the recommended setup |
| `DB_URI` | No | `mongodb://localhost:27017/leetcode_problems_db` |

```dotenv
PORT=3000
DB_URI=mongodb://localhost:27017/leetcode_problems_db
```

### Submission Service

| Variable | Required | Default |
| --- | --- | --- |
| `PORT` | No | `3001` |
| `DB_URI` | No | `mongodb://localhost:27017/leetcode_submission_db` |
| `REDIS_HOST` | No | `localhost` |
| `REDIS_PORT` | No | `6379` |
| `PROBLEM_SERVICE` | No | `http://localhost:3000/api/v1` |

```dotenv
PORT=3001
DB_URI=mongodb://localhost:27017/leetcode_submission_db
REDIS_HOST=localhost
REDIS_PORT=6379
PROBLEM_SERVICE=http://localhost:3000/api/v1
```

### Evaluation Service

| Variable | Required | Default |
| --- | --- | --- |
| `PORT` | No | `3003` |
| `REDIS_HOST` | No | `localhost` |
| `REDIS_PORT` | No | `6379` |
| `PROBLEM_SERVICE` | No | `http://localhost:3000/api/v1` |
| `SUBMISSION_SERVICE` | No | `http://localhost:3001/api/v1` |

```dotenv
PORT=3003
REDIS_HOST=localhost
REDIS_PORT=6379
PROBLEM_SERVICE=http://localhost:3000/api/v1
SUBMISSION_SERVICE=http://localhost:3001/api/v1
```

## Running Locally

Start MongoDB and Redis, then run each service in a separate PowerShell terminal.

### 1. Problem Service

```powershell
cd F:\leetcode-microservices\services\ProblemService
npm install
npm run dev
```

Base URL:

```text
http://localhost:3000/api/v1
```

### 2. Submission Service

```powershell
cd F:\leetcode-microservices\services\SubmissionService
npm install
npm run dev
```

Base URL:

```text
http://localhost:3001/api/v1
```

### 3. Evaluation Service

Start Docker, then run:

```powershell
cd F:\leetcode-microservices\services\EvaluationService
npm install
npm run dev
```

Base URL:

```text
http://localhost:3003/api/v1
```

## Problem Service API

All JSON responses use a `success` flag. Successful create/read/update operations also expose data under `data`.

### Health Check

```http
GET /api/v1/ping
```

Response:

```json
{
  "message": "pong"
}
```

### Create a Problem

```http
POST /api/v1/problems
Content-Type: application/json
```

```json
{
  "title": "Two Sum",
  "description": "Return indices of two numbers that add up to the target.",
  "difficulty": "easy",
  "editorial": "Use a hash map to store previously seen values.",
  "testCases": [
    {
      "input": "[2,7,11,15]\n9",
      "output": "[0,1]"
    }
  ]
}
```

Response: `201 Created`

### List Problems

```http
GET /api/v1/problems
```

### Get a Problem

```http
GET /api/v1/problems/:id
```

Returns `404` when no matching problem exists.

### Find Problems by Difficulty

```http
GET /api/v1/problems/difficulty/:difficulty
```

Allowed values:

- `easy`
- `medium`
- `hard`

### Search Problems

The router and controller expose a search endpoint at:

```http
GET /api/v1/problems/search
```

The source currently contains a search-parameter mismatch: the validator reads `query`, while the controller reads `q`. This should be reconciled before clients depend on search behavior.

### Update a Problem

```http
PUT /api/v1/problems/:id
Content-Type: application/json
```

Fields are optional. Example:

```json
{
  "difficulty": "medium",
  "editorial": "Updated editorial"
}
```

### Delete a Problem

```http
DELETE /api/v1/problems/:id
```

## Submission Model

The Submission Service defines the following submission fields:

```ts
{
  problemId: string;
  code: string;
  language: "c" | "cpp" | "java" | "python";
  status: "pending" | "compiling" | "running" | "accepted" | "wrong_answer";
}
```

The intended submission flow is:

1. Validate the problem through the Problem Service.
2. Store the submission in MongoDB.
3. Add an `evaluate-submission` BullMQ job to the `submission` queue.
4. Process the job in the Evaluation Service.

Submission HTTP routes and evaluation result reporting are not currently wired into `index.router.ts`, and the Evaluation Service's BullMQ queue name and its consumer name differ (`submission` versus `evaluation`). Those names must be aligned to complete the queue integration.

## Available NPM Commands

Run commands inside each service directory.

| Command | Purpose |
| --- | --- |
| `npm install` | Install service dependencies |
| `npm run dev` | Start the TypeScript app with Nodemon |
| `npm run build` | Compile TypeScript into `dist/` |
| `npm start` | Run the compiled `dist/server.js` |

Production start sequence:

```powershell
npm run build
npm start
```

## Data and Logging

- MongoDB connection handlers are defined for each database-backed service.
- Winston writes application logs and rotation configuration is available through the service logger modules.
- Redis connections use retry configuration and BullMQ-compatible settings.
- Each request can receive a correlation ID middleware header for tracing.

## Development Notes

- The Problem, Submission, and Evaluation services are independent npm projects.
- The package names in `package.json` are currently template names and can be updated for clearer service packaging.
- There is no Docker Compose setup or root-level workspace manifest yet.
- The Evaluation Service pulls `python:3.8-slim` and a `cpp:latest` image, but an official `cpp:latest` image may not exist. The worker currently only logs received jobs and does not yet compile or run code.
- Evaluation containers are created with memory, PID, CPU, and network restrictions intended for sandboxing.

## Known Implementation Gaps

- Mount submission controllers and routes in the Submission Service.
- Align the BullMQ queue name between producer and consumer.
- Implement code compilation and test-case execution in Docker containers.
- Update submission status after evaluation.
- Fix the search parameter mismatch.
- Add Docker Compose for MongoDB and Redis.
- Add automated tests and CI validation.
- Add API authentication and authorization if the project is exposed publicly.

## Contributing

1. Create a branch from `main`.
2. Make focused changes in the relevant service.
3. Build the affected service with `npm run build`.
4. Run the service locally and verify the changed API or queue behavior.
5. Open a pull request with setup steps and test evidence.
