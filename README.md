# LeetCode Microservices

A LeetCode-style online judge backend built as TypeScript/Express microservices. Problems are stored in MongoDB, submissions are queued through Redis with BullMQ, and code is meant to be executed in sandboxed Docker containers.

| Service | Suggested port | Responsibility | Status |
| --- | ---: | --- | --- |
| [Problem Service](services/ProblemService) | `3000` | CRUD for problems and test cases (MongoDB), markdown sanitization | Working REST API |
| [Submission Service](services/SubmissionService) | `3001` | Stores submissions and enqueues evaluation jobs | Logic implemented, HTTP routes not mounted yet |
| [Evaluation Service](services/EvaluationService) | `3003` | BullMQ worker and Docker sandbox for running code | Skeleton: logs jobs, does not run code yet |

> **Project status:** work in progress. Only the Problem Service can be used end to end today. See [Known Issues and Roadmap](#known-issues-and-roadmap).

## Architecture

```mermaid
flowchart LR
    Client -->|REST| Problem[Problem Service]
    Client -.->|REST - not mounted yet| Submission[Submission Service]

    Problem --> ProblemDB[(MongoDB<br/>leetcode_problems_db)]
    Submission -->|GET /problems/:id| Problem
    Submission --> SubmissionDB[(MongoDB<br/>leetcode_submission_db)]
    Submission -->|BullMQ job| Redis[(Redis)]
    Redis -.->|Worker - queue name mismatch| Evaluation[Evaluation Service]
    Evaluation -->|Dockerode| Docker[(Sandboxed containers)]
```

Intended submission flow:

1. The client sends a submission (`problemId`, `code`, `language`).
2. The Submission Service fetches the problem from the Problem Service and returns 404 if it does not exist.
3. The submission is saved in MongoDB with status `pending`.
4. An `evaluate-submission` job, containing the submission id, problem, code and language, is added to a BullMQ queue.
5. The Evaluation Service worker picks up the job and runs the code against the test cases in a Docker container *(not implemented yet)*.
6. The submission status is updated with the result *(not implemented yet)*.

## Tech Stack

- **Runtime:** Node.js, TypeScript (ESM, `NodeNext`), `tsx` + `nodemon` for development
- **Web:** Express 5
- **Data:** MongoDB with Mongoose
- **Messaging:** Redis, ioredis, BullMQ
- **Sandbox:** Docker with Dockerode
- **Validation:** Zod
- **HTTP client:** Axios
- **Logging:** Winston + winston-daily-rotate-file, with per-request correlation IDs via `AsyncLocalStorage`
- **Content safety:** `marked` + `sanitize-html` + `turndown` to sanitize problem markdown

## Repository Structure

Each service is a separate npm project. They all share the same layout:

```text
leetcode-microservices/
├── README.md
└── services/
    ├── ProblemService/
    │   └── src/
    │       ├── config/          # env, MongoDB, logger
    │       ├── controllers/
    │       ├── dtos/
    │       ├── helpers/         # markdown sanitizer
    │       ├── middlewares/     # correlation ID, error handlers
    │       ├── models/
    │       ├── repositories/
    │       ├── routers/v1/
    │       ├── services/
    │       ├── utils/           # errors, request helpers
    │       ├── validators/      # Zod schemas and middleware
    │       └── server.ts
    ├── SubmissionService/
    │   └── src/
    │       ├── apis/            # Problem Service client (Axios)
    │       ├── config/          # env, MongoDB, Redis, logger
    │       ├── controllers/
    │       ├── middlewares/
    │       ├── models/
    │       ├── producers/       # BullMQ job producer
    │       ├── queues/
    │       ├── repositories/
    │       ├── routers/v1/
    │       ├── services/
    │       ├── utils/
    │       ├── validators/
    │       └── server.ts
    └── EvaluationService/
        └── src/
            ├── config/          # env, Redis, logger
            ├── consumers/       # BullMQ worker
            ├── controllers/
            ├── middlewares/
            ├── queues/
            ├── routers/v1/
            ├── utils/
            │   └── containers/  # Docker image pull and container creation
            ├── validators/
            └── server.ts
```

There is no root `package.json`, workspace or Docker Compose file. Each service is installed and run on its own.

## Prerequisites

- Node.js 20+ and npm
- MongoDB, by default on `localhost:27017` (Problem and Submission services)
- Redis, by default on `localhost:6379` (Submission and Evaluation services)
- Docker Engine or Docker Desktop, running and reachable by the user who runs the Evaluation Service

## Getting Started

### 1. Install dependencies

```bash
cd services/ProblemService    && npm install && cd ../..
cd services/SubmissionService && npm install && cd ../..
cd services/EvaluationService && npm install && cd ../..
```

### 2. Create a `.env` in each service

> **`PORT` is required.** All three `server.ts` files call `app.listen(process.env.PORT)`, so the default port in `config/index.ts` is only used in the startup log message. If `PORT` is not set, Node binds to a random free port.

**`services/ProblemService/.env`**

```dotenv
PORT=3000
DB_URI=mongodb://localhost:27017/leetcode_problems_db
```

**`services/SubmissionService/.env`**

```dotenv
PORT=3001
DB_URI=mongodb://localhost:27017/leetcode_submission_db
REDIS_HOST=localhost
REDIS_PORT=6379
PROBLEM_SERVICE=http://localhost:3000/api/v1
```

**`services/EvaluationService/.env`**

```dotenv
PORT=3003
REDIS_HOST=localhost
REDIS_PORT=6379
PROBLEM_SERVICE=http://localhost:3000/api/v1
SUBMISSION_SERVICE=http://localhost:3001/api/v1
```

| Variable | Used by | Code default |
| --- | --- | --- |
| `PORT` | all | **effectively required** (see note above) |
| `DB_URI` | Problem, Submission | `mongodb://localhost:27017/leetcode_problems_db` / `leetcode_submission_db` |
| `REDIS_HOST` | Submission, Evaluation | `localhost` |
| `REDIS_PORT` | Submission, Evaluation | `6379` |
| `PROBLEM_SERVICE` | Submission, Evaluation | `http://localhost:3000/api/v1` |
| `SUBMISSION_SERVICE` | Evaluation | `http://localhost:3001/api/v1` |

### 3. Run

Start MongoDB, Redis and Docker first. Then run each service in its own terminal:

```bash
cd services/ProblemService && npm run dev
cd services/SubmissionService && npm run dev
cd services/EvaluationService && npm run dev
```

At startup, the Evaluation Service pulls the `python:3.8-slim` and `cpp:latest` images and then starts a test Python container. See [Known Issues](#known-issues-and-roadmap) about `cpp:latest`.

### NPM scripts (per service)

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run `src/server.ts` with nodemon + tsx (reloads on change) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled `dist/server.js` |

## API Reference

Base URL: `http://localhost:<PORT>/api/v1`

### Health check (all services)

```http
GET /api/v1/ping
```

The ping route validates the **request body** against `{ "message": string }`, so a bare `GET` returns `400`. Send a JSON body:

```bash
curl -X GET http://localhost:3000/api/v1/ping \
  -H "Content-Type: application/json" \
  -d '{"message":"hello"}'
# {"message":"pong"}
```

### Problem Service

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/problems` | Create a problem |
| `GET` | `/problems` | List all problems |
| `GET` | `/problems/:id` | Get a problem by id (404 if not found) |
| `GET` | `/problems/difficulty/:difficulty` | Filter by `easy`, `medium` or `hard` |
| `GET` | `/problems/search` | Search title/description (currently broken, see below) |
| `PUT` | `/problems/:id` | Partially update a problem |
| `DELETE` | `/problems/:id` | Delete a problem (404 if not found) |

#### Create a problem

```http
POST /api/v1/problems
Content-Type: application/json
```

```json
{
  "title": "Two Sum",
  "description": "Return indices of the two numbers that add up to `target`.",
  "difficulty": "easy",
  "editorial": "Use a hash map of value -> index.",
  "testCases": [
    { "input": "[2,7,11,15]\n9", "output": "[0,1]" }
  ]
}
```

- `title`, `description`, `difficulty`, `editorial` and `testCases` are all required by the create schema. `editorial` is a required string, but it can be empty.
- `title` must be unique (unique MongoDB index) and at most 200 characters long.
- `description` and `editorial` are treated as markdown and sanitized: converted to HTML, stripped of unsafe tags, then converted back to markdown.
- Returns `201` with `{ success, message, data }`.

#### List problems

`GET /api/v1/problems` returns:

```json
{ "success": true, "data": { "problems": [ ... ], "total": 1 } }
```

#### Update a problem

`PUT /api/v1/problems/:id`. All fields are optional. Updating a non-existent id currently returns `500` instead of `404`.

#### Response format

- Success: `{ "success": true, "message"?: string, "data": ... }`
- Validation error: `400` with `{ "success": false, "message": "Invalid request ...", "error": <ZodError> }`
- App error: `{ "success": false, "message": string }` with the error's status code
- Documents are returned with `id` in place of `_id`, without `__v`, and with `createdAt` and `updatedAt`.

### Submission Service

The service, repository and controller are implemented, but `SubmissionController` is not mounted in `routers/v1/index.router.ts`. Only `/ping` is reachable today.

Submission model:

```ts
{
  problemId: string;
  code: string;
  language: "c" | "cpp" | "java" | "python";
  status: "pending" | "compiling" | "running" | "accepted" | "wrong_answer"; // default "pending"
  createdAt: Date;
  updatedAt: Date;
}
```

Controller handlers ready to be routed: `createSubmission`, `getSubmissionById`, `getSubmissionsByProblemId`, `deleteSubmissionById`, `updateSubmissionStatus`.

### Evaluation Service

Only `/ping` is exposed. The rest of the service is a BullMQ worker that currently logs each job it receives. Containers are created with these sandbox settings: memory limit, `PidsLimit: 1`, a 50% CPU quota, `NetworkMode: none` and `no-new-privileges`.

## Logging and Tracing

- Every request gets a new UUID correlation ID. It is stored in `AsyncLocalStorage` and set on the incoming request as `x-correlation-id`. It is **not** sent back in the response, and an incoming header is overwritten.
- Logs are JSON and include the correlation ID. They go to the console, `logs/app.log`, `logs/error.log` and daily-rotated `logs/%DATE%-app.log` files (20 MB max size, 14-day retention), relative to the directory the service is started from.

## Known Issues and Roadmap

Bugs found in the current source:

- [ ] **Queue name mismatch:** Submission Service produces to queue `submission`, but the Evaluation Service worker listens on `evaluation` (`EvaluationService/src/utils/constants.ts`). Jobs are never consumed.
- [ ] **Submission routes not mounted** in the Submission Service.
- [ ] **`PORT` default ignored:** `app.listen(process.env.PORT)` should be `app.listen(serverConfig.PORT)`. The Problem Service default (`3001`) also clashes with the Submission Service.
- [ ] **Search always fails:** the validator requires `?query=` but the controller reads `?q=`, so every request gets `400`.
- [ ] **Ping requires a body** on a `GET` request. It should not validate the body.
- [ ] **`cpp:latest` is not an official image.** In `pullImage`, a pull error does `return err` instead of `reject(err)`, so the promise never settles. Startup then likely hangs before the test container is created.
- [ ] **Field name mismatch:** `testcases` in Submission's `IProblemDetails` vs `testCases` in the Problem model.
- [ ] `validateQueryParams` in Submission/Evaluation validates `req.body` instead of `req.query`.
- [ ] An invalid ObjectId in `/problems/:id` returns `500` instead of `400`/`404`.

Planned features:

- [ ] Compile and run code in Docker against test cases (Python, C++, then C and Java)
- [ ] Report results back and update submission status
- [ ] Docker Compose for MongoDB, Redis and the services
- [ ] Automated tests and CI
- [ ] Authentication and rate limiting
- [ ] Rename the `express-typescript-template` package names to the service names

## Contributing

1. Branch from `main`.
2. Keep each change scoped to one service where possible.
3. Run `npm run build` in every service you touched (strict TypeScript, no unused locals or params).
4. Run the service locally and check the changed endpoint or queue flow.
5. Open a pull request with the reproduction or test steps.
