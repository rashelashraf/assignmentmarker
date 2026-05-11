const Unit = require("../models/Unit");

// GET /api/units
exports.listUnits = async (req, res) => {
  try {
    const units = await Unit.find().sort({ createdAt: -1 });
    res.json(units);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// POST /api/units
exports.createUnit = async (req, res) => {
  try {
    const { code, name, description, semester, year } = req.body;
    if (!code || !name) return res.status(400).json({ error: "Code and name are required" });
    const unit = new Unit({ code, name, description, semester, year });
    await unit.save();
    res.status(201).json(unit);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// GET /api/units/:id
exports.getUnit = async (req, res) => {
  try {
    const unit = await Unit.findById(req.params.id);
    if (!unit) return res.status(404).json({ error: "Unit not found" });
    res.json(unit);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// PUT /api/units/:id
exports.updateUnit = async (req, res) => {
  try {
    const { code, name, description, semester, year, active } = req.body;
    const unit = await Unit.findByIdAndUpdate(
      req.params.id,
      { code, name, description, semester, year, active },
      { new: true }
    );
    if (!unit) return res.status(404).json({ error: "Unit not found" });
    res.json(unit);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// DELETE /api/units/:id
exports.deleteUnit = async (req, res) => {
  try {
    const u = await Unit.findByIdAndDelete(req.params.id);
    if (!u) return res.status(404).json({ error: "Unit not found" });
    res.json({ message: "Deleted" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// POST /api/units/:id/students
exports.addStudent = async (req, res) => {
  try {
    const { name, student_id, email } = req.body;
    if (!name) return res.status(400).json({ error: "Student name required" });
    const unit = await Unit.findById(req.params.id);
    if (!unit) return res.status(404).json({ error: "Unit not found" });
    unit.students.push({ name, student_id: student_id || "", email: email || "" });
    await unit.save();
    res.status(201).json(unit);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// DELETE /api/units/:id/students/:studentId
exports.removeStudent = async (req, res) => {
  try {
    const unit = await Unit.findById(req.params.id);
    if (!unit) return res.status(404).json({ error: "Unit not found" });
    unit.students = unit.students.filter(s => s._id.toString() !== req.params.studentId);
    // Also remove from all groups
    unit.groups.forEach(g => {
      g.student_ids = g.student_ids.filter(sid => sid.toString() !== req.params.studentId);
    });
    await unit.save();
    res.json(unit);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// POST /api/units/:id/groups
exports.addGroup = async (req, res) => {
  try {
    const { name, student_ids } = req.body;
    if (!name) return res.status(400).json({ error: "Group name required" });
    const unit = await Unit.findById(req.params.id);
    if (!unit) return res.status(404).json({ error: "Unit not found" });
    unit.groups.push({ name, student_ids: student_ids || [] });
    await unit.save();
    res.status(201).json(unit);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// PUT /api/units/:id/groups/:groupId
exports.updateGroup = async (req, res) => {
  try {
    const { name, student_ids } = req.body;
    const unit = await Unit.findById(req.params.id);
    if (!unit) return res.status(404).json({ error: "Unit not found" });
    const group = unit.groups.id(req.params.groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });
    if (name) group.name = name;
    if (student_ids) group.student_ids = student_ids;
    await unit.save();
    res.json(unit);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// DELETE /api/units/:id/groups/:groupId
exports.removeGroup = async (req, res) => {
  try {
    const unit = await Unit.findById(req.params.id);
    if (!unit) return res.status(404).json({ error: "Unit not found" });
    unit.groups = unit.groups.filter(g => g._id.toString() !== req.params.groupId);
    await unit.save();
    res.json(unit);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
