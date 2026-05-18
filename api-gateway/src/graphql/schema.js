const { gql } = require('apollo-server-express');
const { userClient, videoClient, notificationClient, grpcCall } = require('../grpc/clients');

const typeDefs = gql`
  type User {
    id: String
    username: String
    email: String
    created_at: String
    message: String
  }

  type LoginResult {
    success: Boolean
    token: String
    message: String
    user: User
  }

  type Video {
    id: String
    title: String
    description: String
    url: String
    genre: String
    uploaded_by: String
    duration: Int
    views: Int
    created_at: String
    message: String
  }

  type VideosList {
    videos: [Video]
    total: Int
  }

  type Notification {
    id: String
    user_id: String
    type: String
    title: String
    message: String
    read: Boolean
    created_at: String
    status: String
  }

  type NotificationsList {
    notifications: [Notification]
  }

  type DeleteResult {
    success: Boolean
    message: String
  }

  type Query {
    # User queries
    getUser(id: String!): User
    getAllUsers: [User]

    # Video queries
    getVideo(id: String!): Video
    getAllVideos(genre: String, page: Int, limit: Int): VideosList
    searchVideos(query: String!): VideosList

    # Notification queries
    getUserNotifications(userId: String!): NotificationsList
  }

  type Mutation {
    # User mutations
    register(username: String!, email: String!, password: String!): User
    login(email: String!, password: String!): LoginResult
    updateUser(id: String!, username: String, email: String): User
    deleteUser(id: String!): DeleteResult

    # Video mutations
    addVideo(title: String!, description: String, url: String!, genre: String, uploaded_by: String!, duration: Int): Video
    updateVideo(id: String!, title: String, description: String, genre: String): Video
    deleteVideo(id: String!): DeleteResult
    incrementView(id: String!): Video

    # Notification mutations
    sendNotification(user_id: String!, type: String!, title: String!, message: String!): Notification
    markAsRead(id: String!): Notification
  }
`;

const resolvers = {
  Query: {
    getUser: (_, { id }) => grpcCall(userClient, 'GetUser', { id }),
    getAllUsers: () => grpcCall(userClient, 'GetAllUsers', {}).then(r => r.users),
    getVideo: (_, { id }) => grpcCall(videoClient, 'GetVideo', { id }),
    getAllVideos: (_, { genre = '', page = 1, limit = 10 }) =>
      grpcCall(videoClient, 'GetAllVideos', { genre, page, limit }),
    searchVideos: (_, { query }) => grpcCall(videoClient, 'SearchVideos', { query }),
    getUserNotifications: (_, { userId }) =>
      grpcCall(notificationClient, 'GetUserNotifications', { user_id: userId }),
  },
  Mutation: {
    register: (_, args) => grpcCall(userClient, 'Register', args),
    login: (_, args) => grpcCall(userClient, 'Login', args),
    updateUser: (_, args) => grpcCall(userClient, 'UpdateUser', args),
    deleteUser: (_, { id }) => grpcCall(userClient, 'DeleteUser', { id }),
    addVideo: (_, args) => grpcCall(videoClient, 'AddVideo', args),
    updateVideo: (_, args) => grpcCall(videoClient, 'UpdateVideo', args),
    deleteVideo: (_, { id }) => grpcCall(videoClient, 'DeleteVideo', { id }),
    incrementView: (_, { id }) => grpcCall(videoClient, 'IncrementView', { id }),
    sendNotification: (_, args) => grpcCall(notificationClient, 'SendNotification', args),
    markAsRead: (_, { id }) => grpcCall(notificationClient, 'MarkAsRead', { id }),
  },
};

module.exports = { typeDefs, resolvers };
