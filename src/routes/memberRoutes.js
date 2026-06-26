const express = require('express');
const router = express.Router();

const { getAllMembers, deleteMember, getMyBorrowedBooks } = require('../controllers/memberController');
const { authenticate, authorize } = require('../middleware/auth');
const { mongoIdValidator } = require('../validators');
const { validate } = require('../middleware/validate');

// Member: view own borrowed books
router.get('/me/books', authenticate, authorize('member'), getMyBorrowedBooks);

// Librarian only
router.get('/', authenticate, authorize('librarian'), getAllMembers);
router.delete('/:id', authenticate, authorize('librarian'), mongoIdValidator(), validate, deleteMember);

module.exports = router;
