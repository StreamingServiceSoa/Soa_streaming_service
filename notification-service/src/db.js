// RxDB-based in-memory store for notifications (NoSQL)
// RxDB with memory adapter

let db = null;
const { createRxDatabase } = require('rxdb');
const { getRxStorageMemory } = require('rxdb/plugins/storage-memory');

const notificationSchema = {
  title: 'notification schema',
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id:         { type: 'string', maxLength: 100 },
    user_id:    { type: 'string' },
    type:       { type: 'string' },
    title:      { type: 'string' },
    message:    { type: 'string' },
    read:       { type: 'boolean', default: false },
    created_at: { type: 'string' },
  },
  required: ['id', 'user_id', 'type', 'title', 'message', 'created_at'],
};

async function getDb() {
  if (db) return db;
  db = await createRxDatabase({
    name: 'notificationsdb',
    storage: getRxStorageMemory(),
  });
  await db.addCollections({ notifications: { schema: notificationSchema } });
  console.log('🗄️  RxDB (NoSQL) notifications database initialized');
  return db;
}

module.exports = { getDb };
