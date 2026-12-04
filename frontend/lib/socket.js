// One shared Socket.io connection, created only when the user is logged in.
import { io } from "socket.io-client";
import { getToken } from "./api";

let socket = null;
export function getSocket() {
  if (socket) return socket;
  socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000", {
    auth: { token: getToken() },
    autoConnect: false,
  });
  return socket;
}
export function disconnectSocket() {
  if (socket) { socket.disconnect(); socket = null; }
}
