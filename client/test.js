require('dotenv').config();
const axios = require('axios');

const BASE = process.env.GATEWAY_URL || 'http://localhost:3000';
const api = axios.create({ baseURL: BASE });

let userId = null;
let videoId = null;

function log(label, data) {
  console.log(`\n ok [${label}]`);
  console.log(JSON.stringify(data, null, 2));
}

function err(label, e) {
  console.error(`\n no [${label}] ${e.response?.data?.error || e.message}`);
}

async function runTests() {
  console.log('StreamFlow API Test Client');
  

  //  Health check
  try {
    const r = await api.get('/health');
    log('Health Check', r.data);
  } catch (e) { err('Health Check', e); return; }

  // Register user
  try {
    const r = await api.post('/api/users/register', {
      username: 'alice',
      email: 'alice@streamflow.io',
      password: 'secret123',
    });
    log('Register User', r.data);
    userId = r.data.id;
  } catch (e) { err('Register User', e); }

  //  Login
  try {
    const r = await api.post('/api/users/login', {
      email: 'alice@streamflow.io',
      password: 'secret123',
    });
    log('Login', r.data);
  } catch (e) { err('Login', e); }

  // 4. Get user
  if (userId) {
    try {
      const r = await api.get(`/api/users/${userId}`);
      log('Get User', r.data);
    } catch (e) { err('Get User', e); }
  }

  //  Add a video
  if (userId) {
    try {
      const r = await api.post('/api/videos', {
        title: 'Node.js Microservices Tutorial',
        description: 'Learn how to build microservices with Node.js, gRPC, and Kafka',
        url: 'https://streamflow.io/videos/nodejs-ms.mp4',
        genre: 'Education',
        uploaded_by: userId,
        duration: 3600,
      });
      log('Add Video', r.data);
      videoId = r.data.id;
    } catch (e) { err('Add Video', e); }
  }

  //  all videos
  try {
    const r = await api.get('/api/videos?page=1&limit=5');
    log('Get All Videos', r.data);
  } catch (e) { err('Get All Videos', e); }

  //  Search videos
  try {
    const r = await api.get('/api/videos/search?q=Node');
    log('Search Videos', r.data);
  } catch (e) { err('Search Videos', e); }

  //  Increment view
  if (videoId) {
    try {
      const r = await api.post(`/api/videos/${videoId}/view`);
      log('Increment View', r.data);
    } catch (e) { err('Increment View', e); }
  }

  //  Get user notifications
  if (userId) {
    try {
      const r = await api.get(`/api/notifications/${userId}`);
      log('Get Notifications', r.data);
    } catch (e) { err('Get Notifications', e); }
  }

  //  GraphQL Get all videos
  try {
    const r = await api.post('/graphql', {
      query: `
        query {
          getAllVideos(page: 1, limit: 5) {
            total
            videos {
              id
              title
              genre
              views
              duration
            }
          }
        }
      `,
    });
    log('GraphQL - getAllVideos', r.data.data);
  } catch (e) { err('GraphQL getAllVideos', e); }

  //  GraphQL  Search videos
  try {
    const r = await api.post('/graphql', {
      query: `
        query {
          searchVideos(query: "Node") {
            videos {
              id
              title
              uploaded_by
            }
          }
        }
      `,
    });
    log('GraphQL - searchVideos', r.data.data);
  } catch (e) { err('GraphQL searchVideos', e); }

  //  GraphQL  Get user
  if (userId) {
    try {
      const r = await api.post('/graphql', {
        query: `
          query {
            getUser(id: "${userId}") {
              id
              username
              email
            }
          }
        `,
      });
      log('GraphQL - getUser', r.data.data);
    } catch (e) { err('GraphQL getUser', e); }
  }

  //  Update video
  if (videoId) {
    try {
      const r = await api.put(`/api/videos/${videoId}`, {
        title: 'Node.js Microservices Tutorial (Updated)',
        description: 'Updated description',
        genre: 'Education',
      });
      log('Update Video', r.data);
    } catch (e) { err('Update Video', e); }
  }

  //  Get all users
  try {
    const r = await api.get('/api/users');
    log('Get All Users', r.data);
  } catch (e) { err('Get All Users', e); }

  console.log('\n\n🎉 Test run complete!');
}

runTests().catch(console.error);
