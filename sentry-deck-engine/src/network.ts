import type { GameState } from './types';
import Peer from 'peerjs';

// Type-safe DataConnection type from PeerJS
export type DataConnection = ReturnType<typeof Peer.prototype.connect>;

export type DataHandler = (data: GameState) => void;

export class NetworkManager {
  peer: Peer;
  connections: Map<string, DataConnection>;
  onMessage: DataHandler;

  constructor(onMessage?: DataHandler) {
    this.onMessage = onMessage || (() => {});
    this.peer = new Peer();
    this.connections = new Map();

    this.peer.on('open', () => {
      console.log('PeerJS connected. My ID:', this.peer.id);
    });

    this.peer.on('connection', (conn) => {
      console.log('Incoming connection from:', conn.peer);
      this.connections.set(conn.peer, conn);
      conn.on('data', (data: unknown) => {
        this.handleData(data as GameState);
      });
      conn.on('close', () => {
        console.log('Connection closed from:', conn.peer);
        this.connections.delete(conn.peer);
      });
    });

    this.peer.on('error', (err) => {
      console.error('PeerJS error:', err);
    });
  }

  /** Get my own PeerJS ID (available after 'open' event) */
  getId(): string | undefined {
    return this.peer.id || undefined;
  }

  /** Connect to a remote peer by its ID */
  connectTo(peerId: string): DataConnection | null {
    if (!this.peer.id) {
      console.warn('Peer not ready yet. Cannot connect.');
      return null;
    }
    const conn = this.peer.connect(peerId);
    this.connections.set(peerId, conn);
    conn.on('data', (data: unknown) => {
      this.handleData(data as GameState);
    });
    conn.on('close', () => {
      console.log('Remote connection closed:', peerId);
      this.connections.delete(peerId);
    });
    return conn;
  }

  /** Broadcast a GameState to all connected peers */
  broadcast(state: GameState): void {
    this.connections.forEach((conn) => {
      try {
        conn.send(state);
      } catch (e) {
        console.error('Failed to send to', conn.peer, e);
      }
    });
  }

  /** Disconnect all connections and destroy the peer */
  disconnect(): void {
    this.connections.forEach((conn) => conn.close());
    this.connections.clear();
    this.peer.destroy();
  }

  /** Handle incoming game state data from peers */
  handleData(data: GameState): void {
    console.log('Received game state update');
    this.onMessage(data);
  }
}
