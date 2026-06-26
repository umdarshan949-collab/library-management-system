# 📚 Library Management System API

A RESTful backend for managing a library — built with **Node.js**, **Express.js**, **MongoDB**, and **JWT authentication**. Supports role-based access control with two roles: **Librarian** and **Member**.

---

## 🗂 Project Structure

```
library-management-system/
├── src/
│   ├── app.js                    # Express app entry point
│   ├── config/
│   │   └── database.js           # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js     # Register & login logic
│   │   ├── bookController.js     # Book CRUD + borrow/return
│   │   └── memberController.js   # Member management
│   ├── middleware/
│   │   ├── auth.js               # JWT authentication & role authorization
│   │   ├── errorHandler.js       # Global error handler + 404
│   │   └── validate.js           # express-validator result checker
│   ├── models/
│   │   ├── User.js               # User schema (member/librarian)
│   │   ├── Book.js               # Book schema
│   │   └── BorrowRecord.js       # Borrow/return history schema
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── bookRoutes.js
│   │   └── memberRoutes.js
│   ├── validators/
│   │   └── index.js              # Request validation rules
│   └── utils/
│       └── seeder.js             # Creates default librarian account
├── .env.example
├── .gitignore
└── package.json
```

---

## ⚙️ Tech Stack

| Layer          | Technology              |
|----------------|-------------------------|
| Runtime        | Node.js                 |
| Framework      | Express.js              |
| Database       | MongoDB + Mongoose      |
| Authentication | JSON Web Tokens (JWT)   |
| Password Hash  | bcryptjs                |
| Validation     | express-validator       |
| Security       | helmet, cors            |

---

## 🔐 Environment Variables

Create a `.env` file in the project root (copy from `.env.example`):

```env
PORT=5000
DATABASE_URL=mongodb://localhost:27017/library_management
JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

> ⚠️ Never commit the `.env` file. It is listed in `.gitignore`.

---

## 🗄 Database Setup

### Option A — Local MongoDB
1. Install MongoDB: https://www.mongodb.com/try/download/community
2. Start the service: `mongod`
3. Set `DATABASE_URL=mongodb://localhost:27017/library_management` in `.env`

### Option B — MongoDB Atlas (Cloud)
1. Create a free cluster at https://cloud.mongodb.com
2. Get the connection string and set it as `DATABASE_URL` in `.env`

### Database Schema

**users** collection
| Field      | Type   | Notes                          |
|------------|--------|--------------------------------|
| name       | String | Required                       |
| email      | String | Unique, required               |
| password   | String | Hashed with bcrypt, hidden     |
| role       | String | `member` or `librarian`        |
| timestamps | Date   | createdAt, updatedAt           |

**books** collection
| Field             | Type   | Notes                          |
|-------------------|--------|--------------------------------|
| title             | String | Required                       |
| author            | String | Required                       |
| isbn              | String | Unique, required               |
| category          | String | Required                       |
| quantity          | Number | Total copies, min 0            |
| availableQuantity | Number | Currently available copies     |
| timestamps        | Date   | createdAt, updatedAt           |

**borrowrecords** collection
| Field      | Type     | Notes                             |
|------------|----------|-----------------------------------|
| user       | ObjectId | Ref → User                        |
| book       | ObjectId | Ref → Book                        |
| status     | String   | `borrowed` or `returned`          |
| borrowedAt | Date     | Set on creation                   |
| returnedAt | Date     | Set on return                     |

---

## 🚀 Installation & Running

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd library-management-system
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment
```bash
cp .env.example .env
# Edit .env and fill in your values
```

### 4. Seed the database (creates default librarian)
```bash
npm run seed
```
Default librarian credentials:
- **Email:** `librarian@library.com`
- **Password:** `librarian123`

### 5. Start the server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

The API will be available at `http://localhost:5000`

---

## 📖 API Documentation

All protected routes require:
```
Authorization: Bearer <jwt_token>
```

All responses follow the format:
```json
{ "success": true/false, "message": "...", "data": {} }
```

---

### 🔑 Authentication

#### Register
`POST /api/auth/register`

> Members only. Librarians are seeded directly into the database.

**Request Body:**
```json
{
  "name": "Rohith Kumar",
  "email": "rohith@example.com",
  "password": "password123"
}
```

**Response `201`:**
```json
{
  "success": true,
  "message": "Registration successful.",
  "data": {
    "user": { "_id": "...", "name": "Rohith Kumar", "email": "rohith@example.com", "role": "member" },
    "token": "<jwt_token>"
  }
}
```

---

#### Login
`POST /api/auth/login`

**Request Body:**
```json
{
  "email": "rohith@example.com",
  "password": "password123"
}
```

**Response `200`:**
```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "user": { "_id": "...", "name": "Rohith Kumar", "role": "member" },
    "token": "<jwt_token>"
  }
}
```

---

### 📚 Books

#### Get All Books
`GET /api/books` 🔒 (both roles)

**Query Params (optional):**
| Param    | Description                     |
|----------|---------------------------------|
| search   | Search by title or author       |
| category | Filter by category              |
| page     | Page number (default: 1)        |
| limit    | Results per page (default: 10)  |

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "books": [...],
    "pagination": { "total": 50, "page": 1, "limit": 10, "totalPages": 5 }
  }
}
```

---

#### Get Book by ID
`GET /api/books/:id` 🔒 (both roles)

---

#### Add Book
`POST /api/books` 🔒 **[Librarian only]**

**Request Body:**
```json
{
  "title": "Clean Code",
  "author": "Robert C. Martin",
  "isbn": "9780132350884",
  "category": "Programming",
  "quantity": 5
}
```

---

#### Update Book
`PUT /api/books/:id` 🔒 **[Librarian only]**

Partial updates supported — send only the fields to change.

---

#### Delete Book
`DELETE /api/books/:id` 🔒 **[Librarian only]**

> ⚠️ Fails if the book has active borrows.

---

#### Borrow Book
`POST /api/books/:id/borrow` 🔒 **[Member only]**

**Rules:**
- Book must have `availableQuantity > 0`
- Member cannot borrow the same book twice without returning

**Response `201`:**
```json
{
  "success": true,
  "message": "Book borrowed successfully.",
  "data": { "borrowRecord": { "status": "borrowed", "borrowedAt": "...", "book": {...} } }
}
```

---

#### Return Book
`POST /api/books/:id/return` 🔒 **[Member only]**

**Rules:**
- Member can only return books they have borrowed

---

### 👥 Members

#### Get All Members
`GET /api/members` 🔒 **[Librarian only]**

Supports `page` and `limit` query params.

---

#### Delete Member
`DELETE /api/members/:id` 🔒 **[Librarian only]**

> ⚠️ Fails if the member has active borrows.

---

#### My Borrowed Books
`GET /api/members/me/books` 🔒 **[Member only]**

**Query Params (optional):**
| Param  | Description                          |
|--------|--------------------------------------|
| status | `borrowed` or `returned`             |
| page   | Page number                          |
| limit  | Results per page                     |

---

## 🔒 Authorization Matrix

| Action                 | Member | Librarian |
|------------------------|--------|-----------|
| Register / Login       | ✅     | ✅        |
| View books             | ✅     | ✅        |
| Add / Edit / Delete books | ❌  | ✅        |
| Borrow / Return books  | ✅     | ❌        |
| View all members       | ❌     | ✅        |
| Delete members         | ❌     | ✅        |
| View own borrowed books| ✅     | ❌        |

---

## ❌ Error Responses

| Status | Meaning                              |
|--------|--------------------------------------|
| 400    | Validation error / bad request       |
| 401    | Not authenticated                    |
| 403    | Not authorized (wrong role)          |
| 404    | Resource not found                   |
| 409    | Conflict (duplicate email/ISBN)      |
| 500    | Internal server error                |

**Error format:**
```json
{
  "success": false,
  "message": "Book is currently unavailable."
}
```

**Validation error format:**
```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": [
    { "field": "email", "message": "Please provide a valid email address." }
  ]
}
```

---

## ✨ Bonus Features Implemented

- ✅ **Pagination** on all list endpoints (`page`, `limit`)
- ✅ **Search books** by title or author (`?search=clean code`)
- ✅ **Filter books** by category (`?category=programming`)
- ✅ **Borrow history filter** by status (`?status=returned`)
- ✅ **Active borrow protection** — prevents deleting books/members with open borrows

---

## 🧪 API Testing

You can test with **Postman**, **Thunder Client**, or `curl`.

**Quick test sequence:**
```bash
# 1. Register a member
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'

# 2. Login as librarian
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"librarian@library.com","password":"librarian123"}'

# 3. Add a book (use librarian token)
curl -X POST http://localhost:5000/api/books \
  -H "Authorization: Bearer <librarian_token>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Clean Code","author":"Robert C. Martin","isbn":"123456","category":"Programming","quantity":3}'

# 4. Borrow the book (use member token)
curl -X POST http://localhost:5000/api/books/<book_id>/borrow \
  -H "Authorization: Bearer <member_token>"
```
