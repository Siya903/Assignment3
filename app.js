// app.js
// Employee App backend - single-file implementation
// Requirements: don't change contents of dist/build; all backend code here.


const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');

// create app before any app.use calls
const app = express();

// serve frontend static files (single entry)
app.use(express.static(path.join(__dirname, 'dist', 'FrontEnd')));

// --- Middleware ---
app.use(helmet());
app.use(cors());
app.use(express.json()); // parse JSON bodies
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// --- Serve frontend static files (do not edit your dist build files) ---
// If your frontend build output folder is different, update the path accordingly.
// Many assignments place files in dist/FrontEnd or dist/build; adjust only if necessary.
app.use(express.static(path.join(__dirname, 'dist', 'FrontEnd')));

// --- MongoDB / Mongoose setup ---
const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
if (!MONGODB_URI) {
  console.error('FATAL: MONGODB_URI environment variable not set.');
  console.error('Set MONGODB_URI in a .env file or environment variables and restart.');
  // We won't exit so during automated tests the server process exists; however,
  // in real usage you likely want to stop here. Throwing ensures connection error shown.
}
mongoose.connect('mongodb+srv://siya224130_db_user:POH8TMHiiMM4PQvk@cluster0.dvsbt60.mongodb.net/employeeDB?retryWrites=true&w=majority', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ MongoDB connected'))
.catch(err => console.error('❌ MongoDB error:', err));


// --- Employee schema & model ---
const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true, unique: false },
  phone: { type: String, trim: true },
  department: { type: String, trim: true },
  position: { type: String, trim: true },
  salary: { type: Number, default: 0 },
  // Add any other fields your frontend expects. Keep schema flexible:
}, { timestamps: true });

const Employee = mongoose.model('Employee', employeeSchema);

// --- API routes ---
// Base path: /api/employees

// GET all employees
app.get('/api/employees', async (req, res) => {
  try {
    const employees = await Employee.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: employees });
  } catch (err) {
    console.error('GET /api/employees error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch employees.' });
  }
});

// GET single employee by id
app.get('/api/employees/:id', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: 'Invalid employee id.' });
  }
  try {
    const emp = await Employee.findById(id).lean();
    if (!emp) return res.status(404).json({ success: false, message: 'Employee not found.' });
    res.json({ success: true, data: emp });
  } catch (err) {
    console.error(`GET /api/employees/${id} error:`, err);
    res.status(500).json({ success: false, message: 'Failed to fetch employee.' });
  }
});

// POST create new employee
app.post('/api/employees', async (req, res) => {
  try {
    const payload = req.body;
    // Basic validation - require name and email (adjust based on frontend expectation)
    if (!payload || !payload.name || !payload.email) {
      return res.status(400).json({ success: false, message: 'Name and email are required.' });
    }

    const newEmp = new Employee(payload);
    const saved = await newEmp.save();
    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    console.error('POST /api/employees error:', err);
    // handle mongoose validation errors
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message, errors: err.errors });
    }
    res.status(500).json({ success: false, message: 'Failed to create employee.' });
  }
});

// PUT update employee by id
app.put('/api/employees/:id', async (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: 'Invalid employee id.' });
  }
  try {
    const updated = await Employee.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).lean();
    if (!updated) return res.status(404).json({ success: false, message: 'Employee not found.' });
    res.json({ success: true, data: updated });
  } catch (err) {
    console.error(`PUT /api/employees/${id} error:`, err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    res.status(500).json({ success: false, message: 'Failed to update employee.' });
  }
});

// DELETE employee by id
app.delete('/api/employees/:id', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: 'Invalid employee id.' });
  }
  try {
    const deleted = await Employee.findByIdAndDelete(id).lean();
    if (!deleted) return res.status(404).json({ success: false, message: 'Employee not found.' });
    res.json({ success: true, data: deleted });
  } catch (err) {
    console.error(`DELETE /api/employees/${id} error:`, err);
    res.status(500).json({ success: false, message: 'Failed to delete employee.' });
  }
});

// --- Fallback: serve index.html for SPA routes (so frontend routing works) ---
// --- Fallback: serve index.html for SPA routes ---
// --- Fallback: serve index.html for SPA routes ---
app.use((req, res) => {
  const indexPath = path.join(__dirname, 'dist', 'FrontEnd', 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      console.error('Error sending index.html fallback:', err);
      res.status(500).send('Server error');
    }
  });
});


// --- Start server ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
});
