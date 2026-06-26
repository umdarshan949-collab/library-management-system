const User = require('../models/User');
const BorrowRecord = require('../models/BorrowRecord');

// GET /api/members  (librarian only)
const getAllMembers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const total = await User.countDocuments({ role: 'member' });
    const members = await User.find({ role: 'member' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: {
        members,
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

// DELETE /api/members/:id  (librarian only)
const deleteMember = async (req, res, next) => {
  try {
    const member = await User.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found.' });
    }

    if (member.role !== 'member') {
      return res.status(400).json({ success: false, message: 'You can only delete member accounts.' });
    }

    // Prevent deletion if member has active borrows
    const activeBorrows = await BorrowRecord.countDocuments({ user: req.params.id, status: 'borrowed' });
    if (activeBorrows > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete member. They have ${activeBorrows} book(s) currently borrowed.`,
      });
    }

    await User.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Member deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// GET /api/members/me/books  (member only)
const getMyBorrowedBooks = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = { user: req.user._id };
    if (status && ['borrowed', 'returned'].includes(status)) {
      filter.status = status;
    }

    const total = await BorrowRecord.countDocuments(filter);
    const borrowRecords = await BorrowRecord.find(filter)
      .populate('book', 'title author isbn category quantity availableQuantity')
      .sort({ borrowedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: {
        borrowRecords,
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

module.exports = { getAllMembers, deleteMember, getMyBorrowedBooks };
