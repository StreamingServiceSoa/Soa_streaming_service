const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: 'user-service',
  brokers: [(process.env.KAFKA_BROKER || 'localhost:9092')],
});

const producer = kafka.producer();
let connected = false;

async function connectProducer() {
  try {
    await producer.connect();
    connected = true;
    console.log('📨 User Service Kafka producer connected');
  } catch (err) {
    console.warn('⚠️  Kafka not available, events will be skipped:', err.message);
  }
}

async function produceEvent(topic, message) {
  if (!connected) return;
  try {
    await producer.send({
      topic,
      messages: [{ value: JSON.stringify({ ...message, timestamp: new Date().toISOString() }) }],
    });
    console.log(`📤 Event sent to topic [${topic}]`);
  } catch (err) {
    console.warn('⚠️  Failed to send event:', err.message);
  }
}

connectProducer();

module.exports = { produceEvent };
