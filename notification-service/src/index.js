require('dotenv').config();
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('./db');
const { startConsumer, setDb } = require('./kafka');

const PROTO_PATH = path.join(__dirname, '../../proto/notification.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true,
});
const notificationProto = grpc.loadPackageDefinition(packageDef).notification;

let notifCollection = null;

// Helper to convert RxDocument to plain object
function toPlain(doc) {
  const d = doc.toJSON ? doc.toJSON() : doc;
  return {
    id: d.id,
    user_id: d.user_id,
    type: d.type,
    title: d.title,
    message: d.message,
    read: d.read || false,
    created_at: d.created_at,
    status: 'ok',
  };
}

const handlers = {
  SendNotification: async (call, callback) => {
    try {
      const { user_id, type, title, message } = call.request;
      const doc = {
        id: uuidv4(),
        user_id,
        type,
        title,
        message,
        read: false,
        created_at: new Date().toISOString(),
      };
      const inserted = await notifCollection.insert(doc);
      callback(null, { ...toPlain(inserted), status: 'sent' });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  GetUserNotifications: async (call, callback) => {
    try {
      const { user_id } = call.request;
      const docs = await notifCollection.find({ selector: { user_id } }).exec();
      callback(null, { notifications: docs.map(toPlain) });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  MarkAsRead: async (call, callback) => {
    try {
      const { id } = call.request;
      const doc = await notifCollection.findOne(id).exec();
      if (!doc) return callback({ code: grpc.status.NOT_FOUND, message: 'Notification not found' });
      await doc.patch({ read: true });
      const updated = await notifCollection.findOne(id).exec();
      callback(null, toPlain(updated));
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },
};

async function main() {
  const db = await getDb();
  notifCollection = db.notifications;
  setDb(db);
  await startConsumer();

  const server = new grpc.Server();
  server.addService(notificationProto.NotificationService.service, handlers);
  const port = process.env.GRPC_PORT || 50053;
  server.bindAsync(`0.0.0.0:${port}`, grpc.ServerCredentials.createInsecure(), (err, boundPort) => {
    if (err) { console.error(err); return; }
    server.start();
    console.log(`🔔 Notification Service gRPC listening on port ${boundPort}`);
  });
}

main().catch(console.error);
