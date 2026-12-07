# Million Checkboxes

A real-time collaborative checkbox application built using Node.js, Express, Socket.IO, and Redis.

The application allows multiple users to interact with shared checkboxes, with changes synchronized across connected clients in real time.

## Features

- **Real-time synchronization:** Checkbox changes are broadcast to connected clients using Socket.IO.
- **Redis Pub/Sub:** Redis Pub/Sub distributes checkbox updates across connected backend instances.
- **Shared state management:** Redis stores the checkbox state, allowing multiple backend instances to access shared application data.
- **Rate Limiting:** Redis-backed rate limiting restricts how frequently a client can modify checkboxes.
- **Automatic Key Expiration:** Redis TTL automatically expires rate-limit keys after the configured cooldown period.
- **Connection Management:** Socket.IO manages client connections and disconnections.

## Tech Stack

- **Backend:** Node.js, Express.js
- **Real-time Communication:** Socket.IO
- **In-memory Data Store:** Redis
- **Messaging:** Redis Pub/Sub
- **Frontend:** HTML, CSS, JavaScript

## Architecture

The application uses Redis for shared state management and cross-server communication.

### 1. Client-Server Communication

Socket.IO establishes persistent connections between browsers and the backend servers.

When a user changes a checkbox, the browser emits an event:

`client: CheckBox: Change`

The backend processes the request and updates the shared checkbox state in Redis.

### 2. Redis Pub/Sub

After successfully updating the checkbox state, the backend publishes the change to a Redis channel.

Other backend instances subscribe to the same channel and broadcast the received update to their connected clients.

This allows checkbox changes to synchronize across multiple backend instances.

### 3. Redis-Based Rate Limiting

The application implements a 2-second cooldown for checkbox modifications.

Each Socket.IO connection has an associated Redis key:

`rate-limit:<socket-id>`

The backend checks the previous operation timestamp before accepting a new request.

Redis automatically expires the rate-limit key after the configured cooldown period using TTL.

Requests exceeding the cooldown are rejected, and the frontend receives an error event.

### 4. Shared Checkbox State

The checkbox state is stored in Redis as a serialized array.

This allows multiple backend instances to access the same checkbox state rather than maintaining separate local copies.

## Application Flow

1. A browser establishes a Socket.IO connection with the backend.
2. The frontend retrieves the existing checkbox state through the `/checkboxes` endpoint.
3. A user interacts with a checkbox.
4. The frontend emits a Socket.IO event.
5. The backend checks the Redis-based rate limiter.
6. If accepted, the backend updates the checkbox state in Redis.
7. The backend publishes the change through Redis Pub/Sub.
8. Subscribed backend instances broadcast the update to their connected browsers.
9. If rejected, the backend sends an error event to the requesting client.

## Rate Limiting Behavior

The current implementation applies a 2-second cooldown per Socket.IO connection.

- First request: Accepted.
- Subsequent request within 2 seconds: Rejected.
- After 2 seconds: A new request is accepted.

Rate-limit keys are automatically removed through Redis expiration.

**Note:** The current rate limit is connection-based, not user-based. Different browser tabs have independent Socket.IO IDs and therefore independent cooldowns.

## Future Improvements

- Replace connection-based identification with authenticated user-based rate limiting.
- Implement more advanced rate-limiting algorithms.
- Improve concurrent checkbox state updates using atomic Redis operations.
- Expand the checkbox grid towards the million-checkbox target.
- Add authentication and authorization.
- Add monitoring and performance testing.