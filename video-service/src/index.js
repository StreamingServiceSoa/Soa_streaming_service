require('dotenv').config();
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');
const { produceEvent } = require('./kafka');

const PROTO_PATH = path.join(__dirname, '../../proto/video.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true,
});
const videoProto = grpc.loadPackageDefinition(packageDef).video;

const handlers = {
  AddVideo: async (call, callback) => {
    try {
      const { title, description, url, genre, uploaded_by, duration } = call.request;
      const id = uuidv4();
      const created_at = new Date().toISOString();
      db.prepare(
        'INSERT INTO videos (id, title, description, url, genre, uploaded_by, duration, views, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)'
      ).run(id, title, description || '', url, genre || '', uploaded_by, duration || 0, created_at);

      await produceEvent('video-uploaded', { id, title, genre, uploaded_by, created_at });
      callback(null, { id, title, description, url, genre, uploaded_by, duration, views: 0, created_at, message: 'Video added' });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  GetVideo: (call, callback) => {
    try {
      const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(call.request.id);
      if (!video) return callback({ code: grpc.status.NOT_FOUND, message: 'Video not found' });
      callback(null, video);
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  GetAllVideos: (call, callback) => {
    try {
      const { genre, page = 1, limit = 10 } = call.request;
      const offset = (page - 1) * limit;
      let videos, total;
      if (genre) {
        videos = db.prepare('SELECT * FROM videos WHERE genre = ? LIMIT ? OFFSET ?').all(genre, limit, offset);
        total = db.prepare('SELECT COUNT(*) as c FROM videos WHERE genre = ?').get(genre).c;
      } else {
        videos = db.prepare('SELECT * FROM videos LIMIT ? OFFSET ?').all(limit, offset);
        total = db.prepare('SELECT COUNT(*) as c FROM videos').get().c;
      }
      callback(null, { videos, total });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  UpdateVideo: (call, callback) => {
    try {
      const { id, title, description, genre } = call.request;
      db.prepare('UPDATE videos SET title = ?, description = ?, genre = ? WHERE id = ?')
        .run(title, description, genre, id);
      const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(id);
      if (!video) return callback({ code: grpc.status.NOT_FOUND, message: 'Video not found' });
      callback(null, { ...video, message: 'Video updated' });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  DeleteVideo: (call, callback) => {
    try {
      const result = db.prepare('DELETE FROM videos WHERE id = ?').run(call.request.id);
      if (result.changes === 0) return callback(null, { success: false, message: 'Video not found' });
      callback(null, { success: true, message: 'Video deleted' });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  SearchVideos: (call, callback) => {
    try {
      const { query } = call.request;
      const videos = db.prepare(
        "SELECT * FROM videos WHERE title LIKE ? OR description LIKE ? OR genre LIKE ?"
      ).all(`%${query}%`, `%${query}%`, `%${query}%`);
      callback(null, { videos, total: videos.length });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  IncrementView: async (call, callback) => {
    try {
      db.prepare('UPDATE videos SET views = views + 1 WHERE id = ?').run(call.request.id);
      const video = db.prepare('SELECT * FROM videos WHERE id = ?').get(call.request.id);
      if (!video) return callback({ code: grpc.status.NOT_FOUND, message: 'Video not found' });

      // Emit milestone events
      if (video.views % 100 === 0) {
        await produceEvent('video-milestone', { id: video.id, title: video.title, views: video.views, uploaded_by: video.uploaded_by });
      }
      callback(null, { ...video, message: 'View counted' });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },
};

function main() {
  const server = new grpc.Server();
  server.addService(videoProto.VideoService.service, handlers);
  const port = process.env.GRPC_PORT || 50052;
  server.bindAsync(`0.0.0.0:${port}`, grpc.ServerCredentials.createInsecure(), (err, boundPort) => {
    if (err) { console.error(err); return; }
    server.start();
    console.log(`🎬 Video Service gRPC listening on port ${boundPort}`);
  });
}

main();
