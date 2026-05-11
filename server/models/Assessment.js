const mongoose = require("mongoose");

const CriterionResultSchema = new mongoose.Schema({
  criterion_name: { type: String, required: true },
  criterion_number: { type: Number },
  max_marks: { type: Number, default: 0 },
  awarded_grade: { type: String, enum: ["HD","D","C","P","F","N/A"], default: "P" },
  awarded_marks: { type: Number, default: 0 },
  feedback: { type: String, default: "" },
  strengths: [{ type: String }],
  improvements: [{ type: String }],
  override_marks: { type: Number, default: null },
  override_feedback: { type: String, default: null },
  override_grade: { type: String, default: null },
  is_overridden: { type: Boolean, default: false },
});
CriterionResultSchema.set("toJSON", { virtuals: true });

const AssessmentSchema = new mongoose.Schema({
  student_name: { type: String, default: "Student" },
  student_id_ref: { type: String, default: "" },
  unit_id: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", default: null },
  unit_name: { type: String, default: "" },
  unit_code: { type: String, default: "" },
  group_id: { type: String, default: null },
  group_name: { type: String, default: "" },
  assessment_title: { type: String, default: "" },
  submittee_type: { type: String, enum: ["individual","group"], default: "individual" },
  rubric_id: { type: mongoose.Schema.Types.ObjectId, ref: "Rubric", default: null },
  rubric_filename: { type: String, default: "" },
  rubric_text: { type: String, default: "" },
  answer_filename: { type: String, default: "" },
  answer_text: { type: String, default: "" },
  total_marks: { type: Number, default: 20 },
  status: { type: String, enum: ["pending","analyzing","completed","failed"], default: "pending" },
  error_message: { type: String, default: "" },
  criterion_scores: [CriterionResultSchema],
  overall_comment: { type: String, default: "" },
  overall_comment_override: { type: String, default: null },
  overall_grade: { type: String, default: "" },
  total_awarded: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  has_overrides: { type: Boolean, default: false },
  llm_model: { type: String, default: "" },
  llm_raw_response: { type: String, default: "" },
  llm_input_tokens: { type: Number, default: 0 },
  llm_output_tokens: { type: Number, default: 0 },
  processing_time_ms: { type: Number, default: 0 },
}, { timestamps: true });

AssessmentSchema.pre("save", function (next) {
  if (this.criterion_scores && this.criterion_scores.length > 0) {
    const total = this.criterion_scores.reduce((sum, c) => {
      const marks = c.is_overridden && c.override_marks !== null ? c.override_marks : c.awarded_marks;
      return sum + (marks || 0);
    }, 0);
    this.total_awarded = Math.round(total * 100) / 100;
    this.percentage = Math.round((total / this.total_marks) * 100 * 100) / 100;
    const pct = this.percentage;
    if (pct >= 85) this.overall_grade = "HD";
    else if (pct >= 75) this.overall_grade = "D";
    else if (pct >= 65) this.overall_grade = "C";
    else if (pct >= 50) this.overall_grade = "P";
    else this.overall_grade = "F";
    this.has_overrides = this.criterion_scores.some(c => c.is_overridden);
  }
  next();
});

module.exports = mongoose.model("Assessment", AssessmentSchema);
