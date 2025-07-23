import { Server } from "socket.io";

let io;
const outletConnections = new Map(); // Map<outletId, Set<socket>>

export function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("⚡ Client connected:", socket.id);

    // Listen for outlet registration
    socket.on("registerOutlet", (outletId) => {
      if (!outletConnections.has(outletId)) {
        outletConnections.set(outletId, new Set());
      }
      outletConnections.get(outletId).add(socket);
      socket.outletId = outletId;
      console.log(`📍 Socket ${socket.id} registered to outlet: ${outletId}`);
    });

    // Remove socket from map on disconnect
    socket.on("disconnect", () => {
      const outletId = socket.outletId;
      if (outletId && outletConnections.has(outletId)) {
        outletConnections.get(outletId).delete(socket);
        if (outletConnections.get(outletId).size === 0) {
          outletConnections.delete(outletId);
        }
      }
      console.log("❌ Client disconnected:", socket.id);
    });
  });
}

export function getIO() {
  if (!io) {
    throw new Error("Socket.io not initialized!");
  }
  return io;
}

export function emitToOutlet(outletId, event, data) {
  const sockets = outletConnections.get(outletId);
  if (sockets) {
    for (const socket of sockets) {
      socket.emit(event, data);
    }
  }
}
