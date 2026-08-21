const EventEmitter = require('events');
const bus = new EventEmitter();
bus.setMaxListeners(50);

function emitEvent(type, data) {
  const event = { type, timestamp: new Date().toISOString(), data };
  bus.emit('event', event);
  bus.emit(type, event);
}

function onEvent(callback) {
  bus.on('event', callback);
  return () => bus.off('event', callback);
}

module.exports = { bus, emitEvent, onEvent };
