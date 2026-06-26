const express = require('express');
const router = express.Router();

const {
  getAllBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  borrowBook,
  returnBook,
} = require('../controllers/bookController');

const { authenticate, authorize } = require('../middleware/auth');
const { createBookValidator, updateBookValidator, mongoIdValidator } = require('../validators');
const { validate } = require('../middleware/validate');

// Both roles can view books
router.get('/', authenticate, getAllBooks);
router.get('/:id', authenticate, mongoIdValidator(), validate, getBookById);

// Librarian only
router.post('/', authenticate, authorize('librarian'), createBookValidator, validate, createBook);
router.put('/:id', authenticate, authorize('librarian'), mongoIdValidator(), validate, updateBookValidator, validate, updateBook);
router.delete('/:id', authenticate, authorize('librarian'), mongoIdValidator(), validate, deleteBook);

// Member only
router.post('/:id/borrow', authenticate, authorize('member'), mongoIdValidator(), validate, borrowBook);
router.post('/:id/return', authenticate, authorize('member'), mongoIdValidator(), validate, returnBook);

module.exports = router;
