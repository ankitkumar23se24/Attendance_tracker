const Class = require("../models/subject");
const Attendance = require("../models/attandance");

// Helper: calculate attendance stats
async function calculateAttendance(studentId, classId) {
  const records = await Attendance.find({ student: studentId, class: classId });
  const totalDays = records.length;
  const presentDays = records.filter((r) => r.status === "present").length;
  const attendancePercentage =
    totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : "-";

  // Today's attendance
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);
  const todayRecord = records.find(
    (r) => r.date >= todayStart && r.date <= todayEnd
  );
  const todayStatus = todayRecord ? todayRecord.status : null;

  return { totalDays, presentDays, attendancePercentage, todayStatus };
}

// Teacher dashboard
async function getTeacherDashboard(req, res) {
  try {
    const teacherId = req.session.userId;
    const classesDocs = await Class.find({ teacher: teacherId }).populate("students");

    // Map classes
    const classes = await Promise.all(classesDocs.map(async clsDoc => {
      // If you want, convert class doc to plain object
      const cls = clsDoc.toObject ? clsDoc.toObject() : clsDoc;

      // Map students
      cls.students = await Promise.all(cls.students.map(async student => {
        // student is already a plain object, no need for toObject
        const stats = await calculateAttendance(student._id, cls._id);
        return { ...student, ...stats }; // merge attendance stats
      }));

      return cls;
    }));

    res.render("teacher", { user: req.session.user, classes, success: null, error: null });
  } catch (err) {
    console.error(err);
    res.render("teacher", { user: req.session.user, classes: [], success: null, error: "Error loading dashboard" });
  }
}

// Render attendance form
async function getTakeAttendance(req, res) {
  try {
    const { classId } = req.query;
    const cls = await Class.findById(classId).populate("students");
    if (!cls) return res.send("Class not found");

    if (String(cls.teacher) !== String(req.session.userId))
      return res.status(403).send("Unauthorized");

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const existingRecords = await Attendance.find({
      class: classId,
      date: { $gte: start, $lte: end },
    });
    const markedStudents = new Set(
      existingRecords.map((r) => String(r.student))
    );
    const markedStatus = new Map(
      existingRecords.map((r) => [String(r.student), r.status])
    );

    res.render("takeAttendance", { cls, markedStudents, markedStatus });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error loading attendance form");
  }
}

// Save attendance
async function postTakeAttendance(req, res) {
  try {
    const { classId, attendance } = req.body;
    if (!classId || !attendance || Object.keys(attendance).length === 0)
      return res.status(400).send("Invalid data");

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const existingRecords = await Attendance.find({
      class: classId,
      date: { $gte: start, $lte: end },
    }).select("student");
    const markedStudents = new Set(
      existingRecords.map((r) => String(r.student))
    );

    const newRecords = Object.entries(attendance)
      .filter(
        ([studentId, status]) => studentId && !markedStudents.has(studentId)
      )
      .map(([studentId, status]) => ({
        class: classId,
        student: studentId,
        status,
        date: new Date(),
      }));

    if (newRecords.length > 0) await Attendance.insertMany(newRecords);

    return getTeacherDashboard(req, res); // Refresh dashboard
  } catch (err) {
    console.error(err);
    res.render("teacher", {
      user: req.session.user,
      classes: [],
      success: null,
      error: "Error saving attendance",
    });
  }
}

module.exports = { getTeacherDashboard, getTakeAttendance, postTakeAttendance };
