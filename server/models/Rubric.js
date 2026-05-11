const mongoose = require("mongoose");

const CriterionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  max_marks: { type: Number, default: 0 },
  hd_descriptor: { type: String, default: "" },
  d_descriptor: { type: String, default: "" },
  c_descriptor: { type: String, default: "" },
  p_descriptor: { type: String, default: "" },
  f_descriptor: { type: String, default: "" },
});

const RubricSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    unit_code: { type: String, default: "" },
    assessment_type: { type: String, default: "" },
    total_marks: { type: Number, default: 20 },
    criteria: [CriterionSchema],
    raw_text: { type: String, default: "" },
    source: { type: String, enum: ["upload", "manual"], default: "manual" },
    filename: { type: String, default: "" },
    times_used: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Rubric", RubricSchema);
