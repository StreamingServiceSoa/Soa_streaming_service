const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: 'video-service',
  brokers: [(process.env.KAFKA_BROKER || 'localhost:9092')],
});

const producer = kafka.producer();
const consumer = kafka.consumer({ groupId: 'video-service-group' });
let producerConnected = false;

async function connectProducer() {
  try {
    await producer.connect();
    producerConnected = true;
    console.log('📨 Video Service Kafka producer connected');
  } catch (err) {
    console.warn('⚠️  Kafka producer not available:', err.message);
  }
}

async function produceEvent(topic, message) {
  if (!producerConnected) return;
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

// Consumer: listen for user-registered events (e.g., to welcome new users)
async function startConsumer() {
  try {
    await consumer.connect();
    await consumer.subscribe({ topic: 'user-registered', fromBeginning: false });
    await consumer.run({
      eachMessage: async ({ topic, message }) => {
        const data = JSON.parse(message.value.toString());
        console.log(`📥 [video-service] Received event from [${topic}]:`, data);
        // Could set up personalized video recommendations for new users
      },
    });
    console.log('📥 Video Service Kafka consumer listening on [user-registered]');
  } catch (err) {
    console.warn('⚠️  Kafka consumer not available:', err.message);
  }
}

connectProducer();
startConsumer();

module.exports = { produceEvent };
