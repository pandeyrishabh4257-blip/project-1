const express = require('express');
const router = express.Router();
const { 
  getTodos, 
  createTodo, 
  getTodo, 
  updateTodo, 
  deleteTodo, 
  markComplete 
} = require('../controllers/todoController');

const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.route('/')
  .get(protect, getTodos)
  .post(protect, upload.single('attachment'), createTodo);

router.route('/:id')
  .get(protect, getTodo)
  .put(protect, upload.single('attachment'), updateTodo)
  .delete(protect, deleteTodo);

router.patch('/:id', protect, markComplete);

module.exports = router;
