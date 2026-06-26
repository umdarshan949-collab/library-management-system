const Book = require('../models/Book');
const BorrowRecord = require('../models/BorrowRecord');

// GET /api/books  (accessible by both roles)
const getAllBooks = async (req, res, next) => {
  try {
    const { search, category, page = 1, limit = 10 } = req.query;

    const filter = {};

    // Search by title or author
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } },
      ];
    }

    // Filter by category
    if (category) {
      filter.category = { $regex: category, $options: 'i' };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Book.countDocuments(filter);
    const books = await Book.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: {
        books,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/books/:id
const getBookById = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }
    res.status(200).json({ success: true, data: { book } });
  } catch (error) {
    next(error);
  }
};

// POST /api/books  (librarian only)
const createBook = async (req, res, next) => {
  try {
    const { title, author, isbn, category, quantity, availableQuantity } = req.body;

    // Check for duplicate ISBN
    const existingBook = await Book.findOne({ isbn });
    if (existingBook) {
      return res.status(409).json({ success: false, message: 'A book with this ISBN already exists.' });
    }

    const book = await Book.create({
      title,
      author,
      isbn,
      category,
      quantity,
      availableQuantity: availableQuantity !== undefined ? availableQuantity : quantity,
    });

    res.status(201).json({ success: true, message: 'Book added successfully.', data: { book } });
  } catch (error) {
    next(error);
  }
};

// PUT /api/books/:id  (librarian only)
const updateBook = async (req, res, next) => {
  try {
    const { quantity, availableQuantity, isbn, ...rest } = req.body;

    // If ISBN is being changed, check for duplicates
    if (isbn) {
      const existingBook = await Book.findOne({ isbn, _id: { $ne: req.params.id } });
      if (existingBook) {
        return res.status(409).json({ success: false, message: 'A book with this ISBN already exists.' });
      }
    }

    const updateData = { ...rest };
    if (isbn) updateData.isbn = isbn;
    if (quantity !== undefined) updateData.quantity = quantity;
    if (availableQuantity !== undefined) {
      // Validate availableQuantity doesn't exceed quantity
      const targetQuantity = quantity !== undefined ? quantity : (await Book.findById(req.params.id))?.quantity;
      if (availableQuantity > targetQuantity) {
        return res.status(400).json({
          success: false,
          message: 'Available quantity cannot exceed total quantity.',
        });
      }
      updateData.availableQuantity = availableQuantity;
    }

    const book = await Book.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    res.status(200).json({ success: true, message: 'Book updated successfully.', data: { book } });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/books/:id  (librarian only)
const deleteBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    // Prevent deletion if book has active borrows
    const activeBorrows = await BorrowRecord.countDocuments({ book: req.params.id, status: 'borrowed' });
    if (activeBorrows > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete book. It is currently borrowed by ${activeBorrows} member(s).`,
      });
    }

    await Book.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Book deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// POST /api/books/:id/borrow  (member only)
const borrowBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    // Check availability
    if (book.availableQuantity <= 0) {
      return res.status(400).json({ success: false, message: 'Book is currently unavailable.' });
    }

    // Check if already borrowed
    const existingBorrow = await BorrowRecord.findOne({
      user: req.user._id,
      book: req.params.id,
      status: 'borrowed',
    });
    if (existingBorrow) {
      return res.status(400).json({
        success: false,
        message: 'You have already borrowed this book. Please return it before borrowing again.',
      });
    }

    // Create borrow record and decrease available quantity
    const [borrowRecord] = await Promise.all([
      BorrowRecord.create({ user: req.user._id, book: req.params.id }),
      Book.findByIdAndUpdate(req.params.id, { $inc: { availableQuantity: -1 } }),
    ]);

    await borrowRecord.populate('book', 'title author isbn category');

    res.status(201).json({
      success: true,
      message: 'Book borrowed successfully.',
      data: { borrowRecord },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/books/:id/return  (member only)
const returnBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    // Find active borrow record for this user
    const borrowRecord = await BorrowRecord.findOne({
      user: req.user._id,
      book: req.params.id,
      status: 'borrowed',
    });

    if (!borrowRecord) {
      return res.status(400).json({
        success: false,
        message: 'You have not borrowed this book.',
      });
    }

    // Update borrow record and increase available quantity
    await Promise.all([
      BorrowRecord.findByIdAndUpdate(borrowRecord._id, {
        status: 'returned',
        returnedAt: new Date(),
      }),
      Book.findByIdAndUpdate(req.params.id, { $inc: { availableQuantity: 1 } }),
    ]);

    res.status(200).json({
      success: true,
      message: 'Book returned successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllBooks, getBookById, createBook, updateBook, deleteBook, borrowBook, returnBook };
