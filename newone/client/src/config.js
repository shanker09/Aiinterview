// Centralized URL config (avoid circular deps)
// In development, we proxy /api -> backend (so cookies work correctly).
// In production, set VITE_SERVER_URL and VITE_SOCKET_SERVER_URL.
export const ServerUrl = import.meta.env.VITE_SERVER_URL || "";
export const SocketServerUrl = import.meta.env.VITE_SOCKET_SERVER_URL || "";
