const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

const PROTO_DIR = path.join(__dirname, '../../../proto');

function loadClient(protoFile, packageName, serviceName, address) {
  const packageDef = protoLoader.loadSync(path.join(PROTO_DIR, protoFile), {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });
  const proto = grpc.loadPackageDefinition(packageDef)[packageName];
  return new proto[serviceName](address, grpc.credentials.createInsecure());
}

const userClient = loadClient(
  'user.proto', 'user', 'UserService',
  process.env.USER_SERVICE_URL || 'localhost:50051'
);

const videoClient = loadClient(
  'video.proto', 'video', 'VideoService',
  process.env.VIDEO_SERVICE_URL || 'localhost:50052'
);

const notificationClient = loadClient(
  'notification.proto', 'notification', 'NotificationService',
  process.env.NOTIFICATION_SERVICE_URL || 'localhost:50053'
);

// Promisify a gRPC call
function grpcCall(client, method, request) {
  return new Promise((resolve, reject) => {
    client[method](request, (err, response) => {
      if (err) return reject(err);
      resolve(response);
    });
  });
}

module.exports = { userClient, videoClient, notificationClient, grpcCall };
