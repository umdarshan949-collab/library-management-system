const { body, param } = require('express-validator');

// Auth validators
const registerValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required.')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters.'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required.')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters long.'),

  body('role')
    .optional()
    .custom((value) => {
      // Prevent self-registration as librarian
      if (value && value !== 'member') {
        throw new Error('You can only register as a member.');
      }
      return true;
    }),
];

const loginValidator = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required.'),
];

// Book validators
const createBookValidator = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required.')
    .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters.'),

  body('author')
    .trim()
    .notEmpty().withMessage('Author is required.')
    .isLength({ max: 100 }).withMessage('Author name cannot exceed 100 characters.'),

  body('isbn')
    .trim()
    .notEmpty().withMessage('ISBN is required.'),

  body('category')
    .trim()
    .notEmpty().withMessage('Category is required.')
    .isLength({ max: 50 }).withMessage('Category cannot exceed 50 characters.'),

  body('quantity')
    .notEmpty().withMessage('Quantity is required.')
    .isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer.'),

  body('availableQuantity')
    .optional()
    .isInt({ min: 0 }).withMessage('Available quantity must be a non-negative integer.')
    .custom((value, { req }) => {
      if (value !== undefined && value > req.body.quantity) {
        throw new Error('Available quantity cannot exceed total quantity.');
      }
      return true;
    }),
];

const updateBookValidator = [
  body('title')
    .optional()
    .trim()
    .notEmpty().withMessage('Title cannot be empty.')
    .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters.'),

  body('author')
    .optional()
    .trim()
    .notEmpty().withMessage('Author cannot be empty.')
    .isLength({ max: 100 }).withMessage('Author name cannot exceed 100 characters.'),

  body('isbn')
    .optional()
    .trim()
    .notEmpty().withMessage('ISBN cannot be empty.'),

  body('category')
    .optional()
    .trim()
    .notEmpty().withMessage('Category cannot be empty.'),

  body('quantity')
    .optional()
    .isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer.'),

  body('availableQuantity')
    .optional()
    .isInt({ min: 0 }).withMessage('Available quantity must be a non-negative integer.'),
];

// ID param validator
const mongoIdValidator = (paramName = 'id') => [
  param(paramName)
    .isMongoId().withMessage(`Invalid ${paramName}. Must be a valid ID.`),
];

module.exports = {
  registerValidator,
  loginValidator,
  createBookValidator,
  updateBookValidator,
  mongoIdValidator,
};
