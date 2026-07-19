import { io, Socket } from 'socket.io-client';

class SocketService {
  private socket: Socket | null = null;

  connect(): Socket {
    if (this.socket) return this.socket;

    // Use current window location to connect to Socket.io on the same host/port
    const socketUrl = window.location.origin;
    this.socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 2000,
    });

    this.socket.on('connect', () => {
      console.log('[SocketClient] Connected successfully to WebSocket server');
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[SocketClient] Disconnected:', reason);
    });

    return this.socket;
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Subscribe to vehicle update events
  subscribeToVehicleUpdates(callback: (data: any) => void): () => void {
    const socket = this.connect();
    socket.on('vehicle_update', callback);
    return () => {
      socket.off('vehicle_update', callback);
    };
  }

  // Subscribe to vehicle start/stop events
  subscribeToVehicleStatus(onStart: (data: any) => void, onStop: (data: any) => void): () => void {
    const socket = this.connect();
    socket.on('vehicle_tracking_started', onStart);
    socket.on('vehicle_tracking_stopped', onStop);
    return () => {
      socket.off('vehicle_tracking_started', onStart);
      socket.off('vehicle_tracking_stopped', onStop);
    };
  }

  // Subscribe to state updates or general notifications
  subscribeToStateUpdates(callback: (data: any) => void): () => void {
    const socket = this.connect();
    socket.on('state_update', callback);
    socket.on('initial_geospatial_state', callback);
    return () => {
      socket.off('state_update', callback);
      socket.off('initial_geospatial_state', callback);
    };
  }
}

export const socketService = new SocketService();
