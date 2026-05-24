export const environment = {
  production: false,
  apiUrl: 'http://localhost:5001/api',
  socketUrl: 'http://localhost:5001',
  // Optional TURN server (recommended for production NAT traversal).
  // Fill these with your provider/coturn credentials.
  turnUrl: '',              // e.g., 'turn:turn.yourdomain.com:3478'
  turnUsername: '',         // e.g., 'user'
  turnCredential: ''        // e.g., 'password'
};
