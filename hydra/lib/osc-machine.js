/**
 * OSC Machine for Hydra
 *
 * Easy OSC integration for Hydra live visuals
 *
 * Usage:
 *   // Paste this file into Hydra, then:
 *   osc = new OSCMachine()
 *   osc.connect()  // connects to ws://localhost:8080
 *
 *   // Use OSC values in your visuals:
 *   osc4(60, 0.1, () => osc.get('/lfo1') * 2)
 *     .color(() => osc.get('/color/r'), () => osc.get('/color/g'), () => osc.get('/color/b'))
 *     .out()
 */

class OSCMachine {
  constructor(url = 'ws://localhost:8080') {
    this.url = url;
    this.ws = null;
    this.values = {};
    this.connected = false;
    this.listeners = {};
    this.debug = false;
  }

  /**
   * Connect to OSC bridge server
   */
  connect() {
    console.log(`🎨 OSC Machine: Connecting to ${this.url}...`);

    this.ws = new WebSocket(this.url);

    this.ws.onopen = () => {
      this.connected = true;
      console.log('✓ OSC Machine: Connected!');
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'state') {
          // Initial state
          this.values = data.values;
          if (this.debug) console.log('OSC state loaded:', Object.keys(this.values).length, 'values');
        } else if (data.type === 'osc') {
          // New OSC message
          this.values[data.path] = data.args;

          // Call listeners
          if (this.listeners[data.path]) {
            this.listeners[data.path].forEach(callback => {
              callback(data.args);
            });
          }

          if (this.debug) {
            console.log(`OSC: ${data.path}`, data.args);
          }
        }
      } catch (e) {
        console.error('OSC Machine: Parse error:', e);
      }
    };

    this.ws.onclose = () => {
      this.connected = false;
      console.log('✗ OSC Machine: Disconnected');

      // Auto-reconnect after 2 seconds
      setTimeout(() => {
        console.log('OSC Machine: Reconnecting...');
        this.connect();
      }, 2000);
    };

    this.ws.onerror = (error) => {
      console.error('OSC Machine: WebSocket error:', error);
    };

    return this;
  }

  /**
   * Get an OSC value by path and argument index
   * @param {string} path - OSC path (e.g., '/lfo1')
   * @param {number} index - Argument index (default: 0)
   * @param {number} defaultValue - Default value if not found (default: 0)
   * @returns {number} The OSC value
   */
  get(path, index = 0, defaultValue = 0) {
    if (!this.values[path]) return defaultValue;
    if (index >= this.values[path].length) return defaultValue;
    return this.values[path][index];
  }

  /**
   * Get all arguments for a path as an array
   * @param {string} path - OSC path
   * @returns {array} All arguments
   */
  getAll(path) {
    return this.values[path] || [];
  }

  /**
   * Check if a path has received any messages
   * @param {string} path - OSC path
   * @returns {boolean}
   */
  has(path) {
    return this.values[path] !== undefined;
  }

  /**
   * Listen for changes to a specific OSC path
   * @param {string} path - OSC path to listen to
   * @param {function} callback - Function to call with args when message received
   */
  on(path, callback) {
    if (!this.listeners[path]) {
      this.listeners[path] = [];
    }
    this.listeners[path].push(callback);
    return this;
  }

  /**
   * Remove listener
   * @param {string} path - OSC path
   * @param {function} callback - Callback to remove
   */
  off(path, callback) {
    if (this.listeners[path]) {
      this.listeners[path] = this.listeners[path].filter(cb => cb !== callback);
    }
    return this;
  }

  /**
   * Map OSC value to a range
   * @param {string} path - OSC path
   * @param {number} index - Argument index
   * @param {number} inMin - Input minimum
   * @param {number} inMax - Input maximum
   * @param {number} outMin - Output minimum
   * @param {number} outMax - Output maximum
   * @returns {number} Mapped value
   */
  map(path, index, inMin, inMax, outMin, outMax) {
    const value = this.get(path, index);
    return ((value - inMin) / (inMax - inMin)) * (outMax - outMin) + outMin;
  }

  /**
   * Get OSC value normalized to 0-1 range
   * @param {string} path - OSC path
   * @param {number} index - Argument index
   * @param {number} min - Minimum expected value
   * @param {number} max - Maximum expected value
   * @returns {number} Normalized value (0-1)
   */
  norm(path, index = 0, min = 0, max = 1) {
    return this.map(path, index, min, max, 0, 1);
  }

  /**
   * Smooth OSC values over time using exponential moving average
   * @param {string} path - OSC path
   * @param {number} index - Argument index
   * @param {number} smoothing - Smoothing factor (0-1, higher = smoother but slower)
   * @returns {number} Smoothed value
   */
  smooth(path, index = 0, smoothing = 0.9) {
    const key = `${path}[${index}]`;
    const currentValue = this.get(path, index);

    if (!this._smoothValues) this._smoothValues = {};

    if (this._smoothValues[key] === undefined) {
      this._smoothValues[key] = currentValue;
    } else {
      this._smoothValues[key] = this._smoothValues[key] * smoothing + currentValue * (1 - smoothing);
    }

    return this._smoothValues[key];
  }

  /**
   * Get all current OSC paths
   * @returns {array} Array of OSC paths
   */
  paths() {
    return Object.keys(this.values);
  }

  /**
   * Print current state (useful for debugging)
   */
  print() {
    console.log('OSC Values:');
    Object.keys(this.values).forEach(path => {
      console.log(`  ${path}:`, this.values[path]);
    });
  }

  /**
   * Enable/disable debug logging
   */
  setDebug(enabled) {
    this.debug = enabled;
    return this;
  }

  /**
   * Disconnect from server
   */
  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    return this;
  }
}

// Auto-create global instance if in browser
if (typeof window !== 'undefined') {
  console.log('OSC Machine library loaded! Create instance with: osc = new OSCMachine()');
}

// Export for Node.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = OSCMachine;
}
