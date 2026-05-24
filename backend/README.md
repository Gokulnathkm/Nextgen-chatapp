
## Setup and Installation

### Prerequisites

*   Node.js (LTS version recommended)
*   MongoDB (running locally or a cloud instance)

### Steps

1.  **Clone the repository:**
    ```bash
    git clone <your-repo-url>/chat-app.git
    cd chat-app/backend
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Create a `.env` file:**
    Create a file named `.env` in the `chat-app/backend` directory and add the following environment variables. Replace the placeholder values with your actual configuration.

    ```
    PORT=5000
    MONGO_URI=mongodb://localhost:27017/nextgen-chat
    JWT_SECRET=your_jwt_secret_key_here_must_be_strong
    JWT_EXPIRES_IN=1h
    FRONTEND_URL=http://localhost:4200
    UPLOAD_DIR=./uploads
    MAX_FILE_SIZE=10485760 # 10MB
    TRANSLATION_API_KEY=your_google_cloud_translation_api_key_here # Optional
    WEATHER_API_KEY=your_openweathermap_api_key_here # Optional
    NODE_ENV=development # or production
    ```

4.  **Start the MongoDB server:**
    Ensure your MongoDB instance is running.

5.  **Run the backend:**

    *   **Development mode (with nodemon):**
        ```bash
        npm run dev
        ```
    *   **Production mode:**
        ```bash
        npm start
        ```

    The server will start on the specified `PORT` (default 5000).

## API Endpoints

The API documentation will be available at `docs/api-docs.md`.

## Socket.io Events

The `socketConfig.js` file handles the setup and authentication for Socket.io. Individual event handlers are found in the `src/sockets/` directory.

## Contributing

Contributions are welcome! Please follow the standard GitHub flow:
1.  Fork the repository.
2.  Create a new branch for your feature (`git checkout -b feature/AmazingFeature`).
3.  Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4.  Push to the branch (`git push origin feature/AmazingFeature`).
5.  Open a Pull Request.

## License

This project is licensed under the ISC License.