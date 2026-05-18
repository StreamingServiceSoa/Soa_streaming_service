const { Kafka } = require('kafkajs');
const { v4: uuidv4 } = require('uuid');

const kafka = new Kafka({
  clientId: 'notification-service',
  brokers: [(process.env.KAFKA_BROKER || 'localhost:9092')],
});

const consumer = kafka.consumer({ groupId: 'notification-service-group' });

// Will be set after DB initialises
let dbRef = null;

function setDb(db) {
  dbRef = db;
}

async function startConsumer() {
  try {
    await consumer.connect();
    await consumer.subscribe({ topics: ['user-registered', 'video-uploaded', 'video-milestone'], fromBeginning: false });

    await consumer.run({
      eachMessage: async ({ topic, message }) => {
        const data = JSON.parse(message.value.toString());
        console.log(`📥 [notification-service] Event from [${topic}]:`, data);

        if (!dbRef) return;
        const col = dbRef.notifications;

        let notif = null;

        if (topic === 'user-registered') {
          notif = {
            id: uuidv4(),
            user_id: data.id,
            type: 'welcome',
            title: 'Welcome to StreamFlow!',
            message: `Hi ${data.username}, your account has been created. Start watching now!`,
            read: false,
            created_at: new Date().toISOString(),
          };
        } else if (topic === 'video-uploaded') {
          notif = {
            id: uuidv4(),
            user_id: data.uploaded_by,
            type: 'video-uploaded',
            title: 'Your video is live!',
            message: `"${data.title}" has been successfully uploaded and is now available to viewers.`,
            read: false,
            created_at: new Date().toISOString(),
          };
        } else if (topic === 'video-milestone') {
          notif = {
            id: uuidv4(),
            user_id: data.uploaded_by,
            type: 'milestone',
            title: '🎉 View Milestone!',
            message: `Your video "${data.title}" just reached ${data.views} views!`,
            read: false,
            created_at: new Date().toISOString(),
          };
        }

        if (notif) {
          await col.insert(notif);
          console.log(`🔔 Notification stored for user ${notif.user_id}: ${notif.title}`);
        }
      },
    });

    console.log('📥 Notification Service Kafka consumer listening on [user-registered, video-uploaded, video-milestone]');
  } catch (err) {
    console.warn('⚠️  Kafka consumer not available:', err.message);
  }
}

module.exports = { startConsumer, setDb };
