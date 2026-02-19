const Attendance = require("../models/attandance");
const Class = require("../models/subject");

/* ===========================
   GET: Take Attendance Page
=========================== */
async function getTakeAttendance(req, res) {
  try {
    const { classId } = req.query;
    if (!classId) return res.send("Class ID missing");

    const cls = await Class.findById(classId).populate("students");
    if (!cls) return res.send("Class not found");

    // Teacher ownership check
    if (
      req.session.role === "teacher" &&
      String(cls.teacher) !== String(req.session.userId)
    ) {
      return res.status(403).send("Unauthorized access");
    }

    // Today's date range
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    // Already marked attendance today
    const existingRecords = await Attendance.find({
      class: classId,
      date: { $gte: start, $lte: end },
    });

    const markedStudents = new Set();
    const markedStatus = new Map();

    existingRecords.forEach((r) => {
      markedStudents.add(String(r.student));
      markedStatus.set(String(r.student), r.status);
    });

    res.render("takeAttendance", {
      cls,
      markedStudents,
      markedStatus,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error loading attendance form");
  }
}

/* ===========================
   POST: Save Attendance
=========================== */
async function postTakeAttendance(req, res) {
  try {
    const { classId, attendance } = req.body;

    if (!classId || !attendance) {
      return res.status(400).send("Invalid attendance data");
    }

    // Normalize attendance keys
    const cleanedAttendance = {};
    for (const key of Object.keys(attendance)) {
      const match = key.match(/attendance\[(.*)\]/);
      if (match) cleanedAttendance[match[1]] = attendance[key];
      else cleanedAttendance[key] = attendance[key];
    }

    // Today's date range
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    // Already marked students today
    const existingRecords = await Attendance.find({
      class: classId,
      date: { $gte: start, $lte: end },
    }).select("student");

    const markedStudents = new Set(
      existingRecords.map((r) => String(r.student))
    );

    // Prepare new records
    const newRecords = [];
    for (const [studentId, status] of Object.entries(cleanedAttendance)) {
      if (!markedStudents.has(String(studentId))) {
        newRecords.push({
          class: classId,
          student: studentId,
          status,
          date: new Date(),
        });
      }
    }

    if (newRecords.length > 0) {
      await Attendance.insertMany(newRecords);
    }

    /* ===========================
       REBUILD TEACHER DASHBOARD
    =========================== */

    const teacherId = req.session.userId;

    const classes = await Class.find({ teacher: teacherId }).populate("students");

    const classAttendanceData = [];

    for (const cls of classes) {
      const classAttendance = await Attendance.find({ class: cls._id });

      const studentsData = cls.students.map((student) => {
        const studentRecords = classAttendance.filter(
          (r) => String(r.student) === String(student._id)
        );

        const totalDays = studentRecords.length;
        const presentDays = studentRecords.filter(
          (r) => r.status === "present"
        ).length;

        const attendancePercentage =
          totalDays > 0
            ? Math.round((presentDays / totalDays) * 100)
            : "-";

        const todayRecord = studentRecords.find(
          (r) => r.date >= start && r.date <= end
        );

        return {
          _id: student._id,
          name: student.name,
          rollNumber: student.rollNumber,
          totalDays,
          presentDays,
          attendancePercentage,
          todayStatus: todayRecord ? todayRecord.status : null,
        };
      });

      classAttendanceData.push({
        _id: cls._id,
        className: cls.className,
        subjectCode: cls.subjectCode,
        students: studentsData,
      });
    }

    res.render("teacher", {
      user: req.session.user,
      classes: classAttendanceData,
      success: "Attendance saved successfully",
      error: null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error saving attendance");
  }
}

module.exports = {
  getTakeAttendance,
  postTakeAttendance,
};
