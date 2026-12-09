// lib/websocket.js
class WebSocketService {
    constructor() {
      this.socket = null;
      this.isConnected = false;
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      this.maxReconnectAttempts = 5;
      this.reconnectDelay = 1000;
      this.maxReconnectDelay = 30000;
      this.handlers = new Map();
      this.messageQueue = [];
      this.token = null;
      this.pingInterval = null;
      this.pongTimeout = null;
      this.reconnectTimeout = null;
      this.connectionPromise = null;
      this.userId = null;
      this.lastPingTime = null;
      this.connectionAttemptTime = null;
      this.statusCallbacks = new Set();
      this.debug = process.env.NODE_ENV === 'development';
    }

    // Add status change listener
    onStatusChange(callback) {
      this.statusCallbacks.add(callback);
      return () => this.statusCallbacks.delete(callback);
    }

    // Notify status change
    notifyStatusChange(status) {
      this.statusCallbacks.forEach(callback => {
        try {
          callback(status);
        } catch (error) {
          console.error('Error in status callback:', error);
        }
      });
    }

    // Enhanced logging
    log(level, message, data = null) {
      if (!this.debug && level === 'debug') return;
      
      const timestamp = new Date().toISOString();
      const prefix = `[WebSocket ${timestamp}]`;
      
      switch (level) {
        case 'error':
          console.error(prefix, message, data);
          break;
        case 'warn':
          console.warn(prefix, message, data);
          break;
        case 'info':
          console.log(prefix, message, data);
          break;
        case 'debug':
          console.debug(prefix, message, data);
          break;
        default:
          console.log(prefix, message, data);
      }
    }
  
    async connect(token, userId = null) {
      this.log('info', 'Connection attempt started', { token: !!token, userId });

      // If already connected with same token, return early
      if (this.isConnected && this.token === token && this.userId === userId) {
        this.log('debug', 'Already connected with same credentials');
        return Promise.resolve();
      }
  
      // If already connecting, return the existing promise
      if (this.isConnecting && this.connectionPromise) {
        this.log('debug', 'Connection already in progress, returning existing promise');
        return this.connectionPromise;
      }
  
      // Clean up any existing connection
      if (this.socket) {
        this.log('info', 'Cleaning up existing connection');
        this.disconnect();
      }
  
      this.isConnecting = true;
      this.token = token;
      this.userId = userId;
      this.connectionAttemptTime = Date.now();
      this.notifyStatusChange('connecting');
  
      this.connectionPromise = new Promise((resolve, reject) => {
        try {
          // Determine WebSocket URL based on environment
          let wsUrl;
          if (typeof window !== 'undefined') {
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const host = window.location.host;
            wsUrl = `${protocol}//${host}/ws`;
          } else {
            // Server-side fallback
            wsUrl = process.env.WEBSOCKET_URL || 'wss://devicedecode.com/ws';
          }
  
          // Add authentication parameters
          const url = new URL(wsUrl);
          url.searchParams.set('token', token);
          if (userId) {
            url.searchParams.set('userId', userId);
          }
          
          // Add timestamp to prevent caching
          url.searchParams.set('t', Date.now().toString());
  
          this.log('info', 'Connecting to WebSocket', { url: url.toString().replace(token, '***') });
          this.socket = new WebSocket(url.toString());
  
          // Connection timeout
          const connectionTimeout = setTimeout(() => {
            if (!this.isConnected && this.isConnecting) {
              this.log('error', 'Connection timeout after 15 seconds');
              this.isConnecting = false;
              this.connectionPromise = null;
              this.notifyStatusChange('timeout');
              if (this.socket) {
                this.socket.close();
              }
              reject(new Error('WebSocket connection timeout'));
            }
          }, 15000);
  
          // Set up event listeners
          this.socket.onopen = () => {
            clearTimeout(connectionTimeout);
            this.log('info', 'WebSocket connection established');
            this.isConnected = true;
            this.isConnecting = false;
            this.reconnectAttempts = 0;
            this.connectionPromise = null;
            this.notifyStatusChange('connected');
  
            // Send authentication message
            this.send('authenticate', { 
              token, 
              userId: this.userId,
              timestamp: Date.now(),
              userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'server'
            });
  
            // Process queued messages
            this.processMessageQueue();
  
            // Set up ping/pong mechanism
            this.setupHeartbeat();
  
            resolve();
          };
  
          this.socket.onmessage = (event) => {
            this.handleMessage(event);
          };
          
          this.socket.onclose = (event) => {
            clearTimeout(connectionTimeout);
            this.handleClose(event);
            if (!this.isConnected) {
              this.notifyStatusChange('failed');
              reject(new Error(`WebSocket connection failed: ${event.code} ${event.reason || 'Unknown reason'}`));
            }
          };
          
          this.socket.onerror = (error) => {
            clearTimeout(connectionTimeout);
            this.log('error', 'WebSocket connection error', error);
            this.isConnecting = false;
            this.connectionPromise = null;
            this.notifyStatusChange('error');
            reject(new Error('WebSocket connection error'));
          };
  
        } catch (error) {
          this.isConnecting = false;
          this.connectionPromise = null;
          this.notifyStatusChange('error');
          this.log('error', 'WebSocket connection setup error', error);
          reject(error);
        }
      });
  
      return this.connectionPromise;
    }
  
    handleMessage(event) {
      try {
        let message;
        try {
          message = JSON.parse(event.data);
        } catch (parseError) {
          this.log('error', 'Failed to parse WebSocket message', { data: event.data, error: parseError });
          return;
        }

        this.log('debug', 'Received message', { type: message.type, hasPayload: !!message.payload });
        
        // Handle system messages
        switch (message.type) {
          case 'pong':
            this.handlePong();
            return;
            
          case 'authenticated':
            this.log('info', 'WebSocket authenticated successfully');
            return;
            
          case 'error':
            this.log('error', 'WebSocket server error', message.payload);
            return;
            
          case 'heartbeat':
            // Server heartbeat - respond with pong
            this.send('pong', { timestamp: Date.now() });
            return;

          case 'connection_ack':
            this.log('info', 'Connection acknowledged by server');
            return;
        }
  
        // Handle application messages
        if (message.type && this.handlers.has(message.type)) {
          const handlers = this.handlers.get(message.type);
          this.log('debug', `Processing ${handlers.size} handlers for ${message.type}`);
          
          handlers.forEach(handler => {
            try {
              handler(message.payload || message.data || message);
            } catch (error) {
              this.log('error', `Error in WebSocket handler for ${message.type}`, error);
            }
          });
        } else {
          this.log('warn', `No handlers registered for message type: ${message.type}`, { availableTypes: Array.from(this.handlers.keys()) });
        }
      } catch (error) {
        this.log('error', 'Error processing WebSocket message', { error, rawData: event.data });
      }
    }
  
    handlePong() {
      clearTimeout(this.pongTimeout);
      const latency = this.lastPingTime ? Date.now() - this.lastPingTime : 0;
      this.log('debug', `Pong received (latency: ${latency}ms)`);
    }
  
    handleClose(event) {
      this.log('info', `WebSocket connection closed`, { code: event.code, reason: event.reason, wasClean: event.wasClean });
      
      this.isConnected = false;
      this.isConnecting = false;
      this.connectionPromise = null;
      this.notifyStatusChange('disconnected');
      
      // Clean up intervals and timeouts
      this.clearHeartbeat();
      
      // Determine if we should reconnect
      const wasCleanClose = event.code === 1000;
      const wasAuthError = event.code === 1008 || event.code === 1011;
      const wasServerError = event.code >= 1011 && event.code <= 1014;
      
      if (!wasCleanClose && !wasAuthError && this.reconnectAttempts < this.maxReconnectAttempts) {
        this.log('info', 'Scheduling reconnection attempt');
        this.scheduleReconnect();
      } else if (wasAuthError) {
        this.log('error', 'WebSocket authentication failed, not reconnecting');
        this.notifyStatusChange('auth_failed');
      } else if (wasServerError) {
        this.log('error', 'WebSocket server error, not reconnecting');
        this.notifyStatusChange('server_error');
      } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        this.log('error', 'Max reconnection attempts reached');
        this.notifyStatusChange('max_retries_reached');
      }
    }
  
    scheduleReconnect() {
      if (this.reconnectTimeout) {
        clearTimeout(this.reconnectTimeout);
      }
      
      this.reconnectAttempts++;
      this.notifyStatusChange('reconnecting');
      
      // Exponential backoff with jitter
      const baseDelay = Math.min(
        this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
        this.maxReconnectDelay
      );
      const jitter = Math.random() * 1000;
      const delay = baseDelay + jitter;
      
      this.log('info', `Scheduling reconnect in ${Math.round(delay)}ms`, { 
        attempt: this.reconnectAttempts, 
        maxAttempts: this.maxReconnectAttempts 
      });
      
      this.reconnectTimeout = setTimeout(() => {
        if (this.token) {
          this.connect(this.token, this.userId).catch(error => {
            this.log('error', 'WebSocket reconnect failed', error);
          });
        }
      }, delay);
    }
  
    setupHeartbeat() {
      // Clear any existing heartbeat
      this.clearHeartbeat();
      
      this.log('debug', 'Setting up heartbeat mechanism');
      
      // Send ping every 30 seconds
      this.pingInterval = setInterval(() => {
        if (this.isConnected && this.socket && this.socket.readyState === WebSocket.OPEN) {
          this.lastPingTime = Date.now();
          this.send('ping', { timestamp: this.lastPingTime });
          
          // Set timeout for pong response (10 seconds)
          this.pongTimeout = setTimeout(() => {
            this.log('warn', 'Pong timeout, forcing reconnection');
            this.disconnect();
            if (this.token) {
              this.scheduleReconnect();
            }
          }, 10000);
        } else {
          this.log('warn', 'Heartbeat attempted on closed connection');
        }
      }, 30000);
    }
  
    clearHeartbeat() {
      if (this.pingInterval) {
        clearInterval(this.pingInterval);
        this.pingInterval = null;
        this.log('debug', 'Cleared ping interval');
      }
      if (this.pongTimeout) {
        clearTimeout(this.pongTimeout);
        this.pongTimeout = null;
        this.log('debug', 'Cleared pong timeout');
      }
    }
  
    processMessageQueue() {
      const queueLength = this.messageQueue.length;
      if (queueLength > 0) {
        this.log('info', `Processing ${queueLength} queued messages`);
        let processed = 0;
        
        while (this.messageQueue.length > 0 && processed < 50) { // Limit to prevent infinite loops
          const { event, data } = this.messageQueue.shift();
          if (this.send(event, data)) {
            processed++;
          } else {
            // If send fails, put message back and break
            this.messageQueue.unshift({ event, data });
            break;
          }
        }
        
        this.log('info', `Processed ${processed} messages, ${this.messageQueue.length} remaining`);
      }
    }
  
    disconnect() {
      this.log('info', 'Disconnecting WebSocket');
      
      // Clear all timers
      this.clearHeartbeat();
      if (this.reconnectTimeout) {
        clearTimeout(this.reconnectTimeout);
        this.reconnectTimeout = null;
      }
      
      // Close socket if open
      if (this.socket) {
        const readyState = this.socket.readyState;
        this.log('debug', `Socket ready state: ${readyState}`);
        
        if (readyState === WebSocket.OPEN || readyState === WebSocket.CONNECTING) {
          try {
            this.socket.close(1000, 'Client disconnected');
          } catch (error) {
            this.log('error', 'Error closing WebSocket', error);
          }
        }
        this.socket = null;
      }
      
      // Reset state
      this.isConnected = false;
      this.isConnecting = false;
      this.connectionPromise = null;
      this.reconnectAttempts = 0;
      this.notifyStatusChange('disconnected');
    }
  
    send(event, data = {}) {
      // Validate inputs
      if (!event || typeof event !== 'string') {
        this.log('error', 'Invalid event type for WebSocket send', { event });
        return false;
      }

      // Enhanced connection check
      const isReady = this.isConnected && 
                     this.socket && 
                     this.socket.readyState === WebSocket.OPEN;

      if (!isReady) {
        const reason = !this.isConnected ? 'not connected' : 
                      !this.socket ? 'no socket' : 
                      'socket not open';
        
        this.log('warn', `WebSocket not ready (${reason}), queuing message: ${event}`, { 
          queueSize: this.messageQueue.length 
        });
        
        // Limit queue size to prevent memory issues
        if (this.messageQueue.length < 100) {
          this.messageQueue.push({ event, data, timestamp: Date.now() });
        } else {
          this.log('warn', 'Message queue full, dropping oldest message');
          this.messageQueue.shift();
          this.messageQueue.push({ event, data, timestamp: Date.now() });
        }
        return false;
      }
  
      try {
        const message = JSON.stringify({
          type: event,
          payload: data,
          timestamp: Date.now(),
          userId: this.userId
        });
        
        this.socket.send(message);
        this.log('debug', `Sent message: ${event}`, { payloadSize: JSON.stringify(data).length });
        return true;
      } catch (error) {
        this.log('error', 'Error sending WebSocket message', { event, error });
        
        // Queue the message for retry
        if (this.messageQueue.length < 100) {
          this.messageQueue.push({ event, data, timestamp: Date.now() });
        }
        return false;
      }
    }
  
    subscribe(event, callback) {
      if (!event || typeof event !== 'string') {
        this.log('error', 'Invalid event type for subscription', { event });
        return () => {};
      }
      
      if (typeof callback !== 'function') {
        this.log('error', 'Invalid callback for subscription', { callback });
        return () => {};
      }
      
      if (!this.handlers.has(event)) {
        this.handlers.set(event, new Set());
      }
      
      this.handlers.get(event).add(callback);
      this.log('info', `Subscribed to WebSocket event: ${event}`, { 
        totalHandlers: this.handlers.get(event).size 
      });
      
      // Return unsubscribe function
      return () => {
        if (this.handlers.has(event)) {
          this.handlers.get(event).delete(callback);
          if (this.handlers.get(event).size === 0) {
            this.handlers.delete(event);
          }
          this.log('info', `Unsubscribed from WebSocket event: ${event}`);
        }
      };
    }
  
    // Get detailed connection status
    getStatus() {
      return {
        isConnected: this.isConnected,
        isConnecting: this.isConnecting,
        reconnectAttempts: this.reconnectAttempts,
        maxReconnectAttempts: this.maxReconnectAttempts,
        hasToken: !!this.token,
        hasUserId: !!this.userId,
        readyState: this.socket ? this.socket.readyState : null,
        readyStateText: this.socket ? this.getReadyStateText(this.socket.readyState) : 'No socket',
        queuedMessages: this.messageQueue.length,
        activeHandlers: Array.from(this.handlers.keys()),
        lastPingTime: this.lastPingTime,
        connectionAttemptTime: this.connectionAttemptTime
      };
    }

    getReadyStateText(readyState) {
      switch (readyState) {
        case WebSocket.CONNECTING: return 'CONNECTING';
        case WebSocket.OPEN: return 'OPEN';
        case WebSocket.CLOSING: return 'CLOSING';
        case WebSocket.CLOSED: return 'CLOSED';
        default: return 'UNKNOWN';
      }
    }
  
    // Force reconnection with better error handling
    forceReconnect() {
      this.log('info', 'Forcing WebSocket reconnection');
      this.disconnect();
      
      if (this.token) {
        // Clear any existing reconnect timeout
        if (this.reconnectTimeout) {
          clearTimeout(this.reconnectTimeout);
          this.reconnectTimeout = null;
        }
        
        // Reset reconnect attempts for forced reconnection
        this.reconnectAttempts = 0;
        
        setTimeout(() => {
          this.connect(this.token, this.userId).catch(error => {
            this.log('error', 'Forced reconnect failed', error);
          });
        }, 1000);
      } else {
        this.log('error', 'Cannot reconnect: no token available');
      }
    }

    // Clear old messages from queue
    cleanMessageQueue() {
      const now = Date.now();
      const maxAge = 5 * 60 * 1000; // 5 minutes
      
      const originalLength = this.messageQueue.length;
      this.messageQueue = this.messageQueue.filter(msg => 
        !msg.timestamp || (now - msg.timestamp) < maxAge
      );
      
      const removedCount = originalLength - this.messageQueue.length;
      if (removedCount > 0) {
        this.log('info', `Cleaned ${removedCount} old messages from queue`);
      }
    }
  
    // Clean up everything
    destroy() {
      this.log('info', 'Destroying WebSocket service');
      this.disconnect();
      this.handlers.clear();
      this.messageQueue = [];
      this.statusCallbacks.clear();
      this.token = null;
      this.userId = null;
    }
}

// Create a singleton instance
export const wsService = new WebSocketService();

// Enhanced cleanup and debugging
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    wsService.destroy();
  });

  // Expose wsService to window for debugging in development
  if (process.env.NODE_ENV === 'development') {
    window.wsService = wsService;
  }

  // Periodic cleanup of old messages
  setInterval(() => {
    wsService.cleanMessageQueue();
  }, 60000); // Every minute
}