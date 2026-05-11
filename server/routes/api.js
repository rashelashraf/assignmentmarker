const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const assessCtrl = require("../controllers/assessmentController");
const rubricCtrl = require("../controllers/rubricController");
const unitCtrl = require("../controllers/unitController");

// Helper: run multer middleware and catch errors as JSON
function multerMiddleware(fields) {
  const mw = upload.fields(fields);
  return function (req, res, next) {
    mw(req, res, function (err) {
      if (!err) return next();
      const msg = err.message || "File upload error";
      return res.status(400).json({ error: msg });
    });
  };
}

const assessUpload = multerMiddleware([
  { name: "rubric", maxCount: 1 },
  { name: "answer", maxCount: 1 },
]);

const rubricUpload = multerMiddleware([
  { name: "rubric", maxCount: 1 },
]);

// Assessments
router.post("/assess", assessUpload, assessCtrl.createAssessment);
router.get("/assess", assessCtrl.listAssessments);
router.get("/assess/:id", assessCtrl.getAssessment);
router.patch("/assess/:id/override", assessCtrl.overrideAssessment);
router.get("/assess/:id/report", assessCtrl.downloadReport);
router.delete("/assess/:id", assessCtrl.deleteAssessment);

// Rubrics
router.get("/rubrics", rubricCtrl.listRubrics);
router.post("/rubrics", rubricUpload, rubricCtrl.createRubric);
router.get("/rubrics/:id", rubricCtrl.getRubric);
router.put("/rubrics/:id", rubricCtrl.updateRubric);
router.delete("/rubrics/:id", rubricCtrl.deleteRubric);

// Units
router.get("/units", unitCtrl.listUnits);
router.post("/units", unitCtrl.createUnit);
router.get("/units/:id", unitCtrl.getUnit);
router.put("/units/:id", unitCtrl.updateUnit);
router.delete("/units/:id", unitCtrl.deleteUnit);

// Students
router.post("/units/:id/students", unitCtrl.addStudent);
router.delete("/units/:id/students/:studentId", unitCtrl.removeStudent);

// Groups
router.post("/units/:id/groups", unitCtrl.addGroup);
router.put("/units/:id/groups/:groupId", unitCtrl.updateGroup);
router.delete("/units/:id/groups/:groupId", unitCtrl.removeGroup);

router.get("/health", (req, res) =>
  res.json({ status: "ok", time: new Date().toISOString() })
);

module.exports = router;
