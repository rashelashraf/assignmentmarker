const Rubric = require("../models/Rubric");
const { extractText } = require("../utils/fileExtractor");

// GET /api/rubrics
exports.listRubrics = async (req, res) => {
  try {
    const rubrics = await Rubric.find().select("-raw_text").sort({ createdAt: -1 });
    res.json(rubrics);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// POST /api/rubrics
exports.createRubric = async (req, res) => {
  try {
    const rubricFile = req.files?.rubric?.[0];
    const { name, description, unit_code, assessment_type, total_marks, raw_text, criteria } = req.body;

    let finalText = raw_text || "";
    let filename = "";
    let source = "manual";

    if (rubricFile) {
      finalText = await extractText(rubricFile.buffer, rubricFile.originalname);
      filename = rubricFile.originalname;
      source = "upload";
    }

    let parsedCriteria = [];
    if (criteria) {
      try { parsedCriteria = JSON.parse(criteria); } catch {}
    }

    const rubric = new Rubric({
      name: name || "Untitled Rubric",
      description: description || "",
      unit_code: unit_code || "",
      assessment_type: assessment_type || "",
      total_marks: parseInt(total_marks) || 20,
      raw_text: finalText,
      criteria: parsedCriteria,
      source,
      filename,
    });

    await rubric.save();
    res.status(201).json(rubric);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// GET /api/rubrics/:id
exports.getRubric = async (req, res) => {
  try {
    const rubric = await Rubric.findById(req.params.id);
    if (!rubric) return res.status(404).json({ error: "Rubric not found" });
    res.json(rubric);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// PUT /api/rubrics/:id
exports.updateRubric = async (req, res) => {
  try {
    const { name, description, unit_code, assessment_type, total_marks, raw_text, criteria } = req.body;
    const update = {};
    if (name !== undefined) update.name = name;
    if (description !== undefined) update.description = description;
    if (unit_code !== undefined) update.unit_code = unit_code;
    if (assessment_type !== undefined) update.assessment_type = assessment_type;
    if (total_marks !== undefined) update.total_marks = parseInt(total_marks);
    if (raw_text !== undefined) update.raw_text = raw_text;
    if (criteria !== undefined) {
      try { update.criteria = JSON.parse(criteria); } catch { update.criteria = criteria; }
    }

    const rubric = await Rubric.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!rubric) return res.status(404).json({ error: "Rubric not found" });
    res.json(rubric);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// DELETE /api/rubrics/:id
exports.deleteRubric = async (req, res) => {
  try {
    const r = await Rubric.findByIdAndDelete(req.params.id);
    if (!r) return res.status(404).json({ error: "Rubric not found" });
    res.json({ message: "Deleted" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
