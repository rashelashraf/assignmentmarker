# Feedback Generator v2 — Changes

## New Features

### 🏫 Units & Students
- Create units with code, name, semester/year
- Add students to units (name, ID, email)
- Create groups of multiple students within a unit
- Manage students and groups from the Unit Detail page

### 📋 Rubric Library
- Save rubrics to the database for reuse
- Three input modes: manual builder (with HD/D/C/P/F descriptors), file upload, or paste text
- Rubric Library page shows all saved rubrics with usage count
- When assessing, select a saved rubric from the library

### ⚡ Improved Assessment Flow
- Rubric source: Library (saved), Upload, or Paste
- Submittee source: From Unit (select student or group) or Manual name
- Group assessments supported (submittee_type = "group")

### ✏️ Mark & Comment Overrides
- On the Results page, each criterion has an "Override" button
- Override grade, marks, and feedback per criterion
- Override the overall comment
- Overridden items are visually flagged with a yellow badge
- Reset individual overrides back to AI-generated values
- Totals/percentages/grade automatically recalculate with overrides

### 📊 History Page
- Summary statistics: total, average score, pass rate, grade distribution
- Search by student name, unit, or assessment title
- Table view showing all assessments at a glance
- Modified assessments flagged in history

### 🗃️ Database Schema
- New `Rubric` model: stored rubrics with criteria
- New `Unit` model: units with embedded students and groups
- Updated `Assessment` model: links to rubric_id, unit_id, group_id; supports criterion-level overrides

## New API Endpoints
- `GET/POST /api/rubrics` — list/create rubrics
- `GET/PUT/DELETE /api/rubrics/:id` — manage rubric
- `GET/POST /api/units` — list/create units
- `GET/PUT/DELETE /api/units/:id` — manage unit
- `POST /api/units/:id/students` — add student
- `DELETE /api/units/:id/students/:studentId` — remove student
- `POST /api/units/:id/groups` — create group
- `PUT /api/units/:id/groups/:groupId` — update group
- `DELETE /api/units/:id/groups/:groupId` — remove group
- `PATCH /api/assess/:id/override` — override criterion marks/feedback
