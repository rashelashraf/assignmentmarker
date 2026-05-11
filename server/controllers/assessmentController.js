const Assessment = require("../models/Assessment");
const Rubric = require("../models/Rubric");
const { extractText } = require("../utils/fileExtractor");
const { analyzeAssignment } = require("../utils/llmService");
const { generateFeedbackDocx } = require("../utils/reportGenerator");

// POST /api/assess
exports.createAssessment = async (req, res) => {
  try {
    const rubricFile = req.files?.rubric?.[0];
    const answerFile = req.files?.answer?.[0];
    const {
      rubricText: rubricBody, answerText: answerBody,
      student_name, unit_id, unit_name, unit_code,
      group_id, group_name, assessment_title, total_marks,
      rubric_id, submittee_type,
    } = req.body;

    // Resolve rubric
    let rubricText = "";
    let rubricFilename = "manual_input";
    let resolvedRubricId = null;

    if (rubric_id) {
      const savedRubric = await Rubric.findById(rubric_id);
      if (savedRubric) {
        rubricText = savedRubric.raw_text;
        rubricFilename = savedRubric.filename || savedRubric.name;
        resolvedRubricId = savedRubric._id;
        savedRubric.times_used += 1;
        await savedRubric.save();
      }
    } else if (rubricFile) {
      rubricText = await extractText(rubricFile.buffer, rubricFile.originalname);
      rubricFilename = rubricFile.originalname;
    } else if (rubricBody) {
      rubricText = rubricBody;
    } else {
      return res.status(400).json({ error: "Rubric is required." });
    }

    // Resolve answer
    let answerText = "";
    let answerFilename = "manual_input";
    if (answerFile) {
      answerText = await extractText(answerFile.buffer, answerFile.originalname);
      answerFilename = answerFile.originalname;
    } else if (answerBody) {
      answerText = answerBody;
    } else {
      return res.status(400).json({ error: "Student answer is required." });
    }

    if (rubricText.trim().length < 20) return res.status(400).json({ error: "Rubric text too short." });
    if (answerText.trim().length < 20) return res.status(400).json({ error: "Student answer too short." });

    const marks = parseInt(total_marks) || 20;

    const assessment = new Assessment({
      student_name: student_name || "Student",
      unit_id: unit_id || null,
      unit_name: unit_name || "",
      unit_code: unit_code || "",
      group_id: group_id || null,
      group_name: group_name || "",
      assessment_title: assessment_title || "",
      submittee_type: submittee_type || "individual",
      rubric_id: resolvedRubricId,
      rubric_filename: rubricFilename,
      rubric_text: rubricText.substring(0, 8000),
      answer_filename: answerFilename,
      answer_text: answerText.substring(0, 8000),
      total_marks: marks,
      status: "analyzing",
    });
    await assessment.save();

    res.status(202).json({ message: "Assessment started", assessmentId: assessment._id, status: "analyzing" });

    try {
      const result = await analyzeAssignment(rubricText, answerText, marks);
      assessment.criterion_scores = result.criterion_scores;
      assessment.overall_comment = result.overall_comment;
      assessment.status = "completed";
      assessment.llm_raw_response = result.rawResponse;
      assessment.llm_input_tokens = result.input_tokens;
      assessment.llm_output_tokens = result.output_tokens;
      assessment.llm_model = result.model;
      assessment.processing_time_ms = result.processingTime;
      await assessment.save();
    } catch (llmErr) {
      assessment.status = "failed";
      assessment.error_message = llmErr.message;
      await assessment.save();
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/assess/:id
exports.getAssessment = async (req, res) => {
  try {
    const a = await Assessment.findById(req.params.id);
    if (!a) return res.status(404).json({ error: "Not found" });
    res.json(a);
  } catch (e) {
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/assess
exports.listAssessments = async (req, res) => {
  try {
    const list = await Assessment.find()
      .select("-rubric_text -answer_text -llm_raw_response -criterion_scores")
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: "Internal server error" });
  }
};

// PATCH /api/assess/:id/override — override marks/feedback
exports.overrideAssessment = async (req, res) => {
  try {
    const { criterion_overrides, overall_comment_override } = req.body;
    const a = await Assessment.findById(req.params.id);
    if (!a) return res.status(404).json({ error: "Not found" });
    if (a.status !== "completed") return res.status(400).json({ error: "Assessment not completed" });

    if (criterion_overrides && Array.isArray(criterion_overrides)) {
      criterion_overrides.forEach(({ index, marks, feedback, grade, reset }) => {
        const c = a.criterion_scores[index];
        if (!c) return;
        if (reset) {
          c.is_overridden = false;
          c.override_marks = null;
          c.override_feedback = null;
          c.override_grade = null;
        } else {
          c.is_overridden = true;
          if (marks !== undefined && marks !== null) c.override_marks = parseFloat(marks);
          if (feedback !== undefined) c.override_feedback = feedback;
          if (grade !== undefined) c.override_grade = grade;
        }
      });
    }

    if (overall_comment_override !== undefined) {
      a.overall_comment_override = overall_comment_override || null;
    }

    await a.save();
    res.json(a);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// GET /api/assess/:id/report
exports.downloadReport = async (req, res) => {
  try {
    const a = await Assessment.findById(req.params.id);
    if (!a) return res.status(404).json({ error: "Not found" });
    if (a.status !== "completed") return res.status(400).json({ error: "Not completed" });
    const buffer = await generateFeedbackDocx(a);
    const safeName = (a.student_name || "student").replace(/[^a-zA-Z0-9]/g, "_");
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", `attachment; filename="feedback_${safeName}.docx"`);
    res.send(buffer);
  } catch (e) {
    res.status(500).json({ error: "Report generation failed" });
  }
};

// DELETE /api/assess/:id
exports.deleteAssessment = async (req, res) => {
  try {
    const a = await Assessment.findByIdAndDelete(req.params.id);
    if (!a) return res.status(404).json({ error: "Not found" });
    res.json({ message: "Deleted" });
  } catch (e) {
    res.status(500).json({ error: "Internal server error" });
  }
};
