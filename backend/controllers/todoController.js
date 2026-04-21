const Todo = require('../models/Todo');
const path = require('path');
const fs = require('fs');

// @desc    Get all todos for a user (with search, sort, pagination)
// @route   GET /api/todos
// @access  Private
const getTodos = async (req, res) => {
  try {
    const { search, priority, completed, sort } = req.query;
    
    let query = { userId: req.user.id };

    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }
    if (priority) {
      query.priority = priority;
    }
    if (completed !== undefined) {
      query.completed = completed === 'true';
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'oldest') sortObj = { createdAt: 1 };
    else if (sort === 'dueDate') sortObj = { dueDate: 1 };

    const todos = await Todo.find(query).sort(sortObj);
    res.json(todos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a todo
// @route   POST /api/todos
// @access  Private
const createTodo = async (req, res) => {
  try {
    const { title, description, dueDate, priority } = req.body;
    let attachmentPath = '';

    if (req.file) {
      attachmentPath = `/uploads/${req.file.filename}`;
    }

    if (!title) {
      return res.status(400).json({ message: 'Title is required' });
    }

    const todo = await Todo.create({
      userId: req.user.id,
      title,
      description,
      dueDate,
      priority,
      attachment: attachmentPath,
    });

    res.status(201).json(todo);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single todo
// @route   GET /api/todos/:id
// @access  Private
const getTodo = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);

    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    // Make sure user owns todo
    if (todo.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    res.json(todo);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a todo
// @route   PUT /api/todos/:id
// @access  Private
const updateTodo = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);

    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    if (todo.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    const updatedData = { ...req.body };

    if (req.file) {
      updatedData.attachment = `/uploads/${req.file.filename}`;
      // Optional: Delete old attachment file if desired
    }

    const updatedTodo = await Todo.findByIdAndUpdate(req.params.id, updatedData, {
      new: true,
    });

    res.json(updatedTodo);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a todo
// @route   DELETE /api/todos/:id
// @access  Private
const deleteTodo = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);

    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    if (todo.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }
    
    // Remove attachment if exists
    if (todo.attachment) {
      const filePath = path.join(__dirname, '..', todo.attachment);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await todo.deleteOne();
    res.json({ id: req.params.id, message: 'Todo successfully deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark as complete
// @route   PATCH /api/todos/:id
// @access  Private
const markComplete = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);

    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    if (todo.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    todo.completed = !todo.completed;
    const updatedTodo = await todo.save();

    res.json(updatedTodo);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getTodos,
  createTodo,
  getTodo,
  updateTodo,
  deleteTodo,
  markComplete
};
