/**
 * Generate a formatted DOCX feedback report from an assessment
 */
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, HeadingLevel, BorderStyle, WidthType, ShadingType, LevelFormat,
} = require("docx");

const GRADE_COLORS = {
  HD: "1B5E20", D: "2E7D32", C: "1565C0", P: "E65100", F: "B71C1C",
};

function gradeColor(grade) {
  return GRADE_COLORS[grade] || "333333";
}

async function generateFeedbackDocx(assessment) {
  const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
  const borders = { top: border, bottom: border, left: border, right: border };
  const cellMargins = { top: 80, bottom: 80, left: 120, right: 120 };

  // ── Build criterion rows ──
  const tableRows = [
    // Header row
    new TableRow({
      children: [
        headerCell("Criterion", 3200, borders, cellMargins),
        headerCell("Grade", 900, borders, cellMargins),
        headerCell("Marks", 1000, borders, cellMargins),
        headerCell("Feedback", 4260, borders, cellMargins),
      ],
    }),
  ];

  (assessment.criterion_scores || []).forEach((c) => {
    tableRows.push(
      new TableRow({
        children: [
          new TableCell({
            borders, width: { size: 3200, type: WidthType.DXA }, margins: cellMargins,
            children: [
              new Paragraph({
                children: [new TextRun({ text: c.criterion_name, bold: true, size: 20, font: "Arial" })],
              }),
            ],
          }),
          new TableCell({
            borders, width: { size: 900, type: WidthType.DXA }, margins: cellMargins,
            shading: { fill: gradeColor(c.awarded_grade), type: ShadingType.CLEAR },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: c.awarded_grade, bold: true, size: 22, font: "Arial", color: "FFFFFF" })],
              }),
            ],
          }),
          new TableCell({
            borders, width: { size: 1000, type: WidthType.DXA }, margins: cellMargins,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: `${c.awarded_marks}/${c.max_marks}`, size: 20, font: "Arial" })],
              }),
            ],
          }),
          new TableCell({
            borders, width: { size: 4260, type: WidthType.DXA }, margins: cellMargins,
            children: [
              new Paragraph({
                children: [new TextRun({ text: c.feedback || "", size: 19, font: "Arial" })],
                spacing: { after: 60 },
              }),
            ],
          }),
        ],
      })
    );
  });

  // Total row
  tableRows.push(
    new TableRow({
      children: [
        new TableCell({
          borders, width: { size: 3200, type: WidthType.DXA }, margins: cellMargins,
          shading: { fill: "E8E8E8", type: ShadingType.CLEAR },
          children: [new Paragraph({ children: [new TextRun({ text: "TOTAL", bold: true, size: 22, font: "Arial" })] })],
        }),
        new TableCell({
          borders, width: { size: 900, type: WidthType.DXA }, margins: cellMargins,
          shading: { fill: gradeColor(assessment.overall_grade), type: ShadingType.CLEAR },
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: assessment.overall_grade || "", bold: true, size: 22, font: "Arial", color: "FFFFFF" })],
          })],
        }),
        new TableCell({
          borders, width: { size: 1000, type: WidthType.DXA }, margins: cellMargins,
          shading: { fill: "E8E8E8", type: ShadingType.CLEAR },
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: `${assessment.total_awarded}/${assessment.total_marks}`, bold: true, size: 22, font: "Arial" })],
          })],
        }),
        new TableCell({
          borders, width: { size: 4260, type: WidthType.DXA }, margins: cellMargins,
          shading: { fill: "E8E8E8", type: ShadingType.CLEAR },
          children: [new Paragraph({
            children: [new TextRun({ text: `${assessment.percentage}%`, bold: true, size: 22, font: "Arial" })],
          })],
        }),
      ],
    })
  );

  // ── Build strengths & improvements sections ──
  const detailSections = [];

  (assessment.criterion_scores || []).forEach((c) => {
    detailSections.push(
      new Paragraph({
        spacing: { before: 240, after: 80 },
        children: [new TextRun({ text: `${c.criterion_name} — Detailed Feedback`, bold: true, size: 24, font: "Arial" })],
      })
    );

    if (c.strengths && c.strengths.length > 0) {
      detailSections.push(
        new Paragraph({
          spacing: { before: 80 },
          children: [new TextRun({ text: "Strengths:", bold: true, size: 20, font: "Arial", color: "1B5E20" })],
        })
      );
      c.strengths.forEach((s) => {
        detailSections.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { before: 40 },
            children: [
              new TextRun({ text: "✓ ", color: "1B5E20", size: 20, font: "Arial" }),
              new TextRun({ text: s, size: 20, font: "Arial" }),
            ],
          })
        );
      });
    }

    if (c.improvements && c.improvements.length > 0) {
      detailSections.push(
        new Paragraph({
          spacing: { before: 80 },
          children: [new TextRun({ text: "Areas for Improvement:", bold: true, size: 20, font: "Arial", color: "E65100" })],
        })
      );
      c.improvements.forEach((imp) => {
        detailSections.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { before: 40 },
            children: [
              new TextRun({ text: "→ ", color: "E65100", size: 20, font: "Arial" }),
              new TextRun({ text: imp, size: 20, font: "Arial" }),
            ],
          })
        );
      });
    }
  });

  // ── Assemble Document ──
  const doc = new Document({
    styles: {
      default: { document: { run: { font: "Arial", size: 22 } } },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: { top: 1200, right: 1200, bottom: 1200, left: 1200 },
          },
        },
        children: [
          // Title
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 120 },
            children: [new TextRun({ text: "Assignment Feedback Report", bold: true, size: 32, font: "Arial", color: "1A237E" })],
          }),

          // Metadata
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 300 },
            children: [
              new TextRun({ text: assessment.unit_name ? `${assessment.unit_name} — ` : "", size: 22, font: "Arial", color: "555555" }),
              new TextRun({ text: assessment.assessment_title || "Assessment", size: 22, font: "Arial", color: "555555" }),
            ],
          }),

          ...(assessment.student_name
            ? [new Paragraph({
                spacing: { after: 200 },
                children: [
                  new TextRun({ text: "Student: ", bold: true, size: 22, font: "Arial" }),
                  new TextRun({ text: assessment.student_name, size: 22, font: "Arial" }),
                ],
              })]
            : []),

          // Score Summary Table
          new Paragraph({
            spacing: { before: 200, after: 120 },
            children: [new TextRun({ text: "Assessment Summary", bold: true, size: 26, font: "Arial", color: "1A237E" })],
          }),

          new Table({
            width: { size: 9360, type: WidthType.DXA },
            columnWidths: [3200, 900, 1000, 4260],
            rows: tableRows,
          }),

          // Overall Comment
          new Paragraph({
            spacing: { before: 360, after: 120 },
            children: [new TextRun({ text: "Overall Comment", bold: true, size: 26, font: "Arial", color: "1A237E" })],
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [new TextRun({ text: assessment.overall_comment || "", size: 21, font: "Arial" })],
          }),

          // Detailed Feedback
          new Paragraph({
            spacing: { before: 240, after: 120 },
            children: [new TextRun({ text: "Detailed Criterion Feedback", bold: true, size: 26, font: "Arial", color: "1A237E" })],
          }),
          ...detailSections,

          // Footer
          new Paragraph({
            spacing: { before: 500 },
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `Generated on ${new Date().toLocaleDateString()} | Feedback Generator powered by AI`,
                size: 16, font: "Arial", color: "999999", italics: true,
              }),
            ],
          }),
        ],
      },
    ],
  });

  return Packer.toBuffer(doc);
}

module.exports = { generateFeedbackDocx };

// ── Helper ──
function headerCell(text, width, borders, margins) {
  return new TableCell({
    borders,
    width: { size: width, type: WidthType.DXA },
    margins,
    shading: { fill: "1A237E", type: ShadingType.CLEAR },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text, bold: true, size: 20, font: "Arial", color: "FFFFFF" })],
      }),
    ],
  });
}
