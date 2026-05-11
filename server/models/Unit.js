const mongoose = require("mongoose");

const StudentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  student_id: { type: String, default: "", trim: true },
  email: { type: String, default: "" },
}, { timestamps: true });

const GroupSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  student_ids: [{ type: mongoose.Schema.Types.ObjectId }],
}, { timestamps: true });

const UnitSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    semester: { type: String, default: "" },
    year: { type: String, default: "" },
    students: [StudentSchema],
    groups: [GroupSchema],
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Unit", UnitSchema);
