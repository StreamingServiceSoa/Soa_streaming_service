require('dotenv').config();
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const db = require('./db');
const { produceEvent } = require('./kafka');

const PROTO_PATH = path.join(__dirname, '../../proto/user.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true,
});
const userProto = grpc.loadPackageDefinition(packageDef).user;

// gRPC handlers
const handlers = {
  Register: async (call, callback) => {
    try {
      const { username, email, password } = call.request;
      const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (exists) return callback(null, { message: 'Email already registered' });

      const hashed = await bcrypt.hash(password, 10);
      const id = uuidv4();
      const created_at = new Date().toISOString();
      db.prepare('INSERT INTO users (id, username, email, password, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(id, username, email, hashed, created_at);

      await produceEvent('user-registered', { id, username, email, created_at });
      callback(null, { id, username, email, created_at, message: 'User registered successfully' });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  Login: async (call, callback) => {
    try {
      const { email, password } = call.request;
      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      if (!user) return callback(null, { success: false, message: 'User not found' });

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) return callback(null, { success: false, message: 'Invalid password' });

      const token = Buffer.from(`${user.id}:${Date.now()}`).toString('base64');
      callback(null, {
        success: true, token, message: 'Login successful',
        user: { id: user.id, username: user.username, email: user.email, created_at: user.created_at },
      });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  GetUser: (call, callback) => {
    try {
      const user = db.prepare('SELECT id, username, email, created_at FROM users WHERE id = ?').get(call.request.id);
      if (!user) return callback({ code: grpc.status.NOT_FOUND, message: 'User not found' });
      callback(null, user);
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  GetAllUsers: (call, callback) => {
    try {
      const users = db.prepare('SELECT id, username, email, created_at FROM users').all();
      callback(null, { users });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  UpdateUser: (call, callback) => {
    try {
      const { id, username, email } = call.request;
      db.prepare('UPDATE users SET username = ?, email = ? WHERE id = ?').run(username, email, id);
      const user = db.prepare('SELECT id, username, email, created_at FROM users WHERE id = ?').get(id);
      if (!user) return callback({ code: grpc.status.NOT_FOUND, message: 'User not found' });
      callback(null, { ...user, message: 'User updated' });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  DeleteUser: (call, callback) => {
    try {
      const result = db.prepare('DELETE FROM users WHERE id = ?').run(call.request.id);
      if (result.changes === 0) return callback(null, { success: false, message: 'User not found' });
      callback(null, { success: true, message: 'User deleted' });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },
};

function main() {
  const server = new grpc.Server();
  server.addService(userProto.UserService.service, handlers);
  const port = process.env.GRPC_PORT || 50051;
  server.bindAsync(`0.0.0.0:${port}`, grpc.ServerCredentials.createInsecure(), (err, boundPort) => {
    if (err) { console.error(err); return; }
    server.start();
    console.log(`👤 User Service gRPC listening on port ${boundPort}`);
  });
}

main();
