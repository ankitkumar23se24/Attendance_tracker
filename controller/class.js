const Class = require("../models/subject");
const User = require("../models/users");
const  attendance= require("../models/attandance")

// Create a new class
async function createClass(req, res) {
  try {
    const { className, subjectCode, teacherId } = req.body;

    // Validate teacher
    const teacher = await User.findById(teacherId);
    if (
      req.session.role !== "teacher" 
    ) {
      return res.status(403).send("Unauthorized access");
    }

    // Check if the class already exists for this teacher
    const existingClass = await Class.findOne({
      subjectCode: subjectCode,
      teacher: teacher._id,
    });

    if (existingClass) {
      // Fetch teacher's classes to render dashboard with message
      const classes = await Class.find({ teacher: teacher._id }).populate("students");
      return res.render("teacher", {
        user: teacher,
        classes,
        attendance: [],
        error: "Class already exists for this teacher!",
      });
    }

    // Create class with empty students array
    await Class.create({
      className,
      subjectCode,
      teacher: teacher._id,
      students: [],
    });

    // Fetch updated classes for teacher
    const classes = await Class.find({ teacher: teacher._id }).populate("students");

    return res.render("teacher", {
      user: teacher,
      classes,
      attendance: [],
      success: "Class created successfully!",
    });
  } catch (err) {
    console.error(err);
    return res.send("Error creating class");
  }
};

// Add student to class by rollNumber
async function addStudentToClass(req, res) {
  try {
    const { classId, rollNumber } = req.body;

    // Find the student
    const student = await User.findOne({ rollNumber, role: "student" });
    if (!student) {
      // Fetch teacher and classes to render dashboard
      const cls = await Class.findById(classId).populate("students");
      const teacher = await User.findById(cls.teacher);
      const classes = await Class.find({ teacher: teacher._id }).populate("students");

      return res.render("teacher", {
        user: teacher,
        classes,
        attendance: [],
        error: `Student with roll number ${rollNumber} not found!`,
      });
    }

    // Find the class
    const cls = await Class.findById(classId);
    if (!cls) return res.send("Class not found");

    // Check if student is already in class
    if (cls.students.includes(student._id)) {
      const teacher = await User.findById(cls.teacher);
      const classes = await Class.find({ teacher: teacher._id }).populate("students");

      return res.render("teacher", {
        user: teacher,
        classes,
        attendance: [],
        error: `Student ${student.name} is already in this class!`,
      });
    }

    // Add student to class
    cls.students.push(student._id);
    await cls.save();

    // Fetch updated classes
    const teacher = await User.findById(cls.teacher);
    const classes = await Class.find({ teacher: teacher._id }).populate("students");

    return res.render("teacher", {
      user: teacher,
      classes,
      attendance: [],
      success: `Student ${student.name} added successfully!`,
    });

  } catch (err) {
    console.error(err);
    return res.send("Error adding student to class");
  }
}

async function deleteClass(req, res) {
  try {
    const { classId } = req.body;

    // Find the class
    const cls = await Class.findById(classId);
    if (!cls) return res.send("Class not found");

    const teacher = await User.findById(cls.teacher);
    if (!teacher) return res.send("Teacher not found");

    // Delete all attendance records related to this class
    await attendance.deleteMany({ class: classId });

    // Delete the class
    await Class.findByIdAndDelete(classId);

    // Fetch updated classes
    const classes = await Class.find({ teacher: teacher._id }).populate("students");

    return res.render("teacher", {
      user: teacher,
      classes,
      success: `Class "${cls.className}" deleted successfully!`,
      error: null
    });
  } catch (err) {
    console.error(err);
    return res.render("teacher", {
      user: req.session.user,
      classes: [],
      success: null,
      error: "Error deleting class"
    });
  }
}

module.exports = { deleteClass };


module.exports = { createClass, addStudentToClass,deleteClass };
