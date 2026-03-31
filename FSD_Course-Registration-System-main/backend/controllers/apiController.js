const Student = require('../models/Student');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

// Register a new user (Student or Admin)
exports.registerStudent = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        const studentExists = await Student.findOne({ email });
        if (studentExists) return res.status(400).json({ message: 'User already exists' });

        const student = await Student.create({ name, email, password, role: role || 'student' });
        res.status(201).json({ _id: student._id, name: student.name, email: student.email, role: student.role });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Login user
exports.loginStudent = async (req, res) => {
    try {
        const { email, password } = req.body;
        const student = await Student.findOne({ email, password });
        if (!student) return res.status(401).json({ message: 'Invalid credentials' });
        
        res.json({ _id: student._id, name: student.name, email: student.email, role: student.role });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- NEW: Add a Course ---
exports.addCourse = async (req, res) => {
    try {
        const { title, courseCode, credits } = req.body;
        const courseExists = await Course.findOne({ courseCode });
        
        if (courseExists) return res.status(400).json({ message: 'Course code already exists' });

        const course = await Course.create({ title, courseCode, credits });
        res.status(201).json(course);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get all available courses
exports.getCourses = async (req, res) => {
    try {
        const courses = await Course.find();
        res.json(courses);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Enroll in a course
exports.enrollCourse = async (req, res) => {
    try {
        const { studentId, courseId } = req.body;
        const existingEnrollment = await Enrollment.findOne({ student: studentId, course: courseId });
        
        if (existingEnrollment) return res.status(400).json({ message: 'Already enrolled in this course' });

        const enrollment = await Enrollment.create({ student: studentId, course: courseId });
        res.status(201).json(enrollment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get student's enrollments
exports.getStudentEnrollments = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({ student: req.params.studentId }).populate('course');
        res.json(enrollments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

