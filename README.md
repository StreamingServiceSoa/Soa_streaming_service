#  Plateforme de Streaming Vidéo


##  Architecture
```
Client (REST / GraphQL)
        │
        ▼
  ┌─────────────┐
  │ API Gateway │  ← REST (HTTP/1.1 + JSON) + GraphQL
  │  :3000      │
  └──────┬──────┘
         │ gRPC (HTTP/2 + Protobuf)
   ┌─────┼────────────────┐
   ▼     ▼                ▼
┌──────┐ ┌──────────┐ ┌────────────────┐
│ User │ │  Video   │ │ Notification   │
│ Svc  │ │  Svc     │ │ Svc            │
│:50051│ │ :50052   │ │ :50053         │
│SQLite│ │ SQLite   │ │ RxDB (NoSQL)   │
└──┬───┘ └────┬─────┘ └───────┬────────┘
   │  Kafka   │    Kafka      │
   └──────────┴───────────────┘
              Kafka Broker :9092
```

---

##  Microservices

| Service              | Port  | DB            | Rôle                                          |
|----------------------|-------|---------------|-----------------------------------------------|
| **API Gateway**      | 3000  | —             | Point d'entrée REST + GraphQL → gRPC          |
| **User Service**     | 50051 | SQLite3       | Inscription, authentification, gestion users  |
| **Video Service**    | 50052 | SQLite3       | Upload, recherche, lecture, comptage de vues  |
| **Notification Svc** | 50053 | RxDB (NoSQL)  | Notifications event-driven via Kafka          |

---

##  Topics Kafka

| Topic              | Producteur      | Consommateur(s)              | Déclencheur métier                         |
|--------------------|-----------------|------------------------------|--------------------------------------------|
| `user-registered`  | User Service    | Video Svc, Notification Svc  | Nouvel utilisateur inscrit                 |
| `video-uploaded`   | Video Service   | Notification Svc             | Nouvelle vidéo publiée                     |
| `video-milestone`  | Video Service   | Notification Svc             | Vidéo atteint  (×100)   vue                |

---

##  Endpoints REST (API Gateway)

### Users `/api/users`
| Méthode | Route                | Description              |
|---------|----------------------|--------------------------|
| POST    | `/register`          | Inscription              |
| POST    | `/login`             | Authentification         |
| GET     | `/`                  | Liste tous les utilisateurs |
| GET     | `/:id`               | Détails d'un utilisateur |
| PUT     | `/:id`               | Mise à jour              |
| DELETE  | `/:id`               | Suppression              |

### Videos `/api/videos`
| Méthode | Route                | Description              |
|---------|----------------------|--------------------------|
| GET     | `/`                  | Liste (filtrage genre, pagination) |
| GET     | `/search?q=...`      | Recherche par mots-clés  |
| GET     | `/:id`               | Détails d'une vidéo      |
| POST    | `/`                  | Ajouter une vidéo        |
| PUT     | `/:id`               | Modifier une vidéo       |
| DELETE  | `/:id`               | Supprimer une vidéo      |
| POST    | `/:id/view`          | Incrémenter les vues     |

### Notifications `/api/notifications`
| Méthode | Route                | Description              |
|---------|----------------------|--------------------------|
| GET     | `/:userId`           | Notifications d'un user  |
| POST    | `/`                  | Envoyer une notification |
| PUT     | `/:id/read`          | Marquer comme lue        |

---

##  GraphQL

### Pourquoi GraphQL ?

GraphQL est utilisé dans ce projet pour permettre au client de demander **précisément les champs dont il a besoin**, évitant ainsi le sur-fetching ou le sous-fetching inhérent aux APIs REST classiques.



### Types

```graphql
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
}

type NotificationsList {
  notifications: [Notification]
}

type DeleteResult {
  success: Boolean
  message: String
}
```

---

### Queries

| Query | Arguments | Description |
|-------|-----------|-------------|
| `getUser` | `id: String!` | Récupère un utilisateur par ID |
| `getAllUsers` | — | Liste tous les utilisateurs |
| `getVideo` | `id: String!` | Récupère une vidéo par ID |
| `getAllVideos` | `genre: String, page: Int, limit: Int` | Liste les vidéos avec filtrage et pagination |
| `searchVideos` | `query: String!` | Recherche de vidéos par mots-clés |
| `getUserNotifications` | `userId: String!` | Récupère les notifications d'un utilisateur |





### Mutations

| Mutation | Arguments | Description |
|----------|-----------|-------------|
| `register` | `username!, email!, password!` | Inscription d'un utilisateur |
| `login` | `email!, password!` | Authentification |
| `updateUser` | `id!, username, email` | Mise à jour d'un utilisateur |
| `deleteUser` | `id!` | Suppression d'un utilisateur |
| `addVideo` | `title!, url!, uploaded_by!, description, genre, duration` | Ajout d'une vidéo |
| `updateVideo` | `id!, title, description, genre` | Mise à jour d'une vidéo |
| `deleteVideo` | `id!` | Suppression d'une vidéo |
| `incrementView` | `id!` | Incrémentation du compteur de vues |
| `sendNotification` | `user_id!, type!, title!, message!` | Envoi d'une notification |
| `markAsRead` | `id!` | Marquer une notification comme lue |




```

> **Endpoint GraphQL :** `http://localhost:3000/graphql` 

---

##  Bases de données

### User Service — SQLite3
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  created_at TEXT NOT NULL
);
```

### Video Service — SQLite3
```sql
CREATE TABLE videos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  url TEXT NOT NULL,
  genre TEXT,
  uploaded_by TEXT NOT NULL,
  duration INTEGER DEFAULT 0,
  views INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);
```

### Notification Service — RxDB 
```json
{
  "id": "string (PK)",
  "user_id": "string",
  "type": "string",
  "title": "string",
  "message": "string",
  "read": "boolean",
  "created_at": "string"
}
```

---

# Installation et exécution

### Prérequis
- Node.js v18+
- npm
- Kafka 3.x (avec Zookeeper) — télécharger depuis https://kafka.apache.org/downloads

### Démarrage

**1. Zookeeper** 
```bash

.\bin\windows\zookeeper-server-start.bat .\config\zookeeper.properties
```

**2. Kafka** 
```bash

.\bin\windows\kafka-server-start.bat .\config\server.properties
```

**3. Installer les dépendances**
```bash
npm run install:all
```

**4. Lancer les services **
```bash

cd user-service 
 npm start


cd video-service 
 npm start

cd notification-service 
 npm start

cd api-gateway 
 npm start
```

**5. Lancer le client de test**
```bash
cd client 
 npm test
```

---

## 🌐 URLs

| Endpoint              | URL                                    |
|-----------------------|----------------------------------------|
| API Gateway           | http://localhost:3000                  |
| Health Check          | http://localhost:3000/health           |
| GraphQL Playground    | http://localhost:3000/graphql          |
| REST API              | http://localhost:3000/api              |

---

## 📂 Structure du projet

```
soa_p/
├── proto/                        
│   ├── video.proto
│   └── notification.proto
├── api-gateway/                
│   └── src/
│       ├── index.js
│       ├── grpc/clients.js
│       ├── routes/
│       └── graphql/schema.js
├── user-service/                 
│       ├── index.js
│       ├── db.js
│       └── kafka.js
├── video-service/               
│   └── src/
│       ├── index.js
│       ├── db.js
│       └── kafka.js
├── notification-service/      
│       ├── index.js
│       ├── db.js
│       └── kafka.js
├── client/                      
│   └── test.js
└── README.md
```

---


