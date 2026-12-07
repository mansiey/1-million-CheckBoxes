# Million Checkboxes

A real-time collaborative checkbox application built with Node.js, Express, Socket.IO, and Redis.

The application allows multiple users to interact with shared checkboxes in real time. Changes made by one user are synchronized across multiple browser clients and backend server instances using WebSockets and Redis Pub/Sub.

The application also implements Redis-backed rate limiting to control how frequently clients can modify checkbox states.

## Features

- **Real-time Updates:** Checkbox changes are instantly broadcast to connected clients using Socket.IO.
- **Shared State Persistence:** Redis stores the checkbox state so that newly started server instances can retrieve existing data.
- **Multi-Server Synchronization:** Redis Pub/Sub enables multiple Node.js server instances to communicate and synchronize updates.
- **Redis-Based Rate Limiting:** Restricts checkbox modification requests using a configurable cooldown period.
- **TTL-Based Key Expiration:** Redis automatically expires rate-limit keys after the configured cooldown period.
- **Request Rejection Handling:** Excessive requests are rejected by the backend, and clients receive error events through Socket.IO.
- **Dynamic Checkbox Rendering:** Checkbox elements are generated dynamically based on the state received from the backend.
- **Scalable Architecture:** Separates client-server communication from inter-server communication and shared state management.

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime for the backend |
| Express.js | HTTP server and API endpoints |
| Socket.IO | Real-time bidirectional communication |
| Redis / Valkey | Shared state storage and rate limiting |
| Redis Pub/Sub | Communication between backend instances |
| ioredis | Redis client for Node.js |
| Docker | Running the Redis-compatible service |
| HTML, CSS, JavaScript | Frontend |

## Architecture

The application uses two communication layers:

1. **Socket.IO:** Handles real-time communication between browsers and their connected backend server.
2. **Redis Pub/Sub:** Handles communication between multiple backend server instances.

Redis also acts as the shared storage layer for checkbox state and rate-limiting information.

### System Architecture

```text
                  Browser Clients
                 /              \
                /                \
          Socket.IO           Socket.IO
              |                   |
              v                   v
        Node Server 1        Node Server 2
              |                   |
              +---------+---------+
                        |
                  Redis / Valkey
                        |
             +----------+----------+
             |                     |
        State Storage         Redis Pub/Sub
             |
        Rate Limiting
```

### How It Works

**1. Initial Connection**

- A browser connects to a Node.js server using Socket.IO.
- The frontend requests the existing checkbox state through the `/checkboxes` API.
- The backend retrieves the saved state from Redis.
- The frontend dynamically renders the checkboxes.

**2. Checkbox Update**

When a user changes a checkbox:

- The frontend emits a Socket.IO event containing the checkbox index and its new value.
- The backend checks whether the client has exceeded the configured rate limit.
- If the request is allowed, the backend retrieves the existing checkbox state from Redis.
- It updates the corresponding checkbox value.
- The updated state is saved back to Redis.
- The backend publishes the checkbox change through Redis Pub/Sub.

**3. Real-Time Synchronization**

- All subscribed backend instances receive the published Redis message.
- Each backend instance broadcasts the update to its connected browser clients using Socket.IO.
- Connected browsers update the corresponding checkbox without refreshing the page.

**4. New Server Instance**

When a new backend instance starts:

- It connects to the same Redis instance.
- It subscribes to the Redis Pub/Sub channel.
- When a browser connects, the backend retrieves the existing checkbox state from Redis.
- The frontend renders the existing state instead of starting with empty checkboxes.

**5. Redis-Based Rate Limiting**

The application implements a 2-second cooldown for checkbox modification requests.

- Each Socket.IO connection is assigned a unique rate-limit key in Redis.
- Before processing a checkbox modification, the backend checks the corresponding Redis key.
- If the key already exists within the cooldown period, the request is rejected.
- If the request is accepted, Redis stores the current timestamp with an expiration time of 2 seconds.
- Redis automatically deletes the rate-limit key after its TTL expires.
- The backend sends an error event to the requesting client when a request is rejected.
- The frontend displays a notification and reverts the rejected checkbox to its previous state.

**Note:** Rate limiting is currently connection-based rather than user-based. Different browser tabs have independent Socket.IO connections and therefore independent rate limits.

## Project Structure

```text
million-checkboxes/
│
├── public/
│   ├── index.html
│   └── style.css
│
├── index.js
├── redis-connection.js
├── docker-compose.yml
├── package.json
├── package-lock.json
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- pnpm
- Docker Desktop
- Git

### 1. Clone the Repository

```bash
git clone <your-repository-url>
```

Navigate into the project directory:

```bash
cd million-checkboxes
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Start Redis / Valkey

Start the Redis-compatible service using Docker Compose:

```bash
docker compose up -d
```

Make sure the service is accessible on port `6379`.

### 4. Start the Backend Server

```bash
node index.js
```

By default, the application runs on port `8000`.

Open:

```text
http://localhost:8000
```

### 5. Run Multiple Server Instances

To test synchronization across multiple backend instances, open separate terminals.

**Terminal 1:**

Windows CMD:

```cmd
set PORT=8000 && node index.js
```

macOS / Linux / Git Bash:

```bash
export PORT=8000 && node index.js
```

**Terminal 2:**

Windows CMD:

```cmd
set PORT=8001 && node index.js
```

macOS / Linux / Git Bash:

```bash
export PORT=8001 && node index.js
```

Open both addresses:

- http://localhost:8000
- http://localhost:8001

Interact with checkboxes in either browser and observe the real-time synchronization.

You can also test rate limiting by making multiple checkbox modifications within the 2-second cooldown period.

Each browser connection has its own rate limit.

## Key Concepts Learned

This project explores several important backend development concepts:

- WebSockets and real-time communication.
- Socket.IO event-based communication.
- Redis as shared application state storage.
- Redis Pub/Sub for inter-server messaging.
- Redis-based rate limiting.
- Redis TTL and automatic key expiration.
- Multiple Node.js server instances.
- Client-server communication.
- Docker-based infrastructure.
- Separation of persistence and real-time event broadcasting.
- Request validation and rejection handling.

## Future Improvements

- Handle concurrent checkbox updates safely.
- Improve input validation and error handling.
- Introduce automated backend tests.
- Optimize state storage for a larger number of checkboxes.
- Implement user-based rate limiting instead of connection-based rate limiting.
- Explore advanced rate-limiting algorithms.
- Add deployment support.
- Implement horizontal scaling behind a load balancer.

## Purpose

This project was built as a hands-on exploration of WebSockets, Redis, rate limiting, and distributed backend communication.

The primary goal is to understand how multiple backend instances can coordinate and maintain a shared application state while serving multiple connected clients, along with controlling excessive client requests using shared Redis-backed rate-limiting mechanisms.