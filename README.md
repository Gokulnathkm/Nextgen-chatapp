# Next-Gen Real-Time Chat Platform (MEAN Stack)

This repository contains the source code for a fully-featured, real-time chat platform built using the MEAN stack (MongoDB, Express, Angular, Node.js). It includes advanced features like in-chat games, event planning, bot integrations, and real-time translation.

## Project Structure

The project is organized into a monorepo structure with distinct directories for the backend and frontend:

-   **/backend**: The Node.js/Express server that provides the REST API and manages WebSocket connections with Socket.io.
-   **/frontend**: The Angular single-page application that serves as the client-side interface.
-   **/docs**: Contains architecture diagrams, API documentation, and other project-related documents.
-   **/scripts**: Includes utility scripts, such as a Dockerfile for containerization.

## Core Features

-   **Real-time Messaging:** Group and private chats with typing indicators and message receipts.
-   **Secure Authentication:** JWT-based user registration and login.
-   **User Profiles:** Customizable user profiles with avatars and bios.
-   **Rich Media Sharing:** Upload and share images, videos, and files.

## Advanced Features

-   **In-Chat Games:** Play interactive games like Tic-Tac-Toe directly within a chat room.
-   **Event Planning:** Create events, invite users, and create polls.
-   **Integrated Chatbots:** A framework for adding custom bots (e.g., `/weather`, `/remind`).
-   **Message Scheduling & Translation:** (Under development)

## Getting Started

### Prerequisites

-   Node.js (v18 or later)
-   MongoDB
-   Angular CLI
-   Docker (optional, for containerized deployment)

### Local Development

1.  **Clone the repository:**
    ```bash
    git clone <your-repo-url>
    cd chat-app
    ```

2.  **Setup Backend:**
    -   Navigate to the backend directory: `cd backend`
    -   Install dependencies: `npm install`
    -   Create a `.env` file from the root `.env` example.
    -   Start the backend server: `npm run dev`
    -   The server will run on `http://localhost:5000`.

3.  **Setup Frontend:**
    -   Open a new terminal and navigate to the frontend directory: `cd frontend`
    -   Install dependencies: `npm install`
    -   Start the frontend development server: `npm start`
    -   The application will be available at `http://localhost:4200`.

### Using the Start Script

A convenience script is provided to start both servers concurrently.

```bash
chmod +x scripts/start.sh
./scripts/start.sh