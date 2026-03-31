const express = require('express');
const router = express.Router();
const { 
    registerStudent, loginStudent, getCourses, addCourse, enrollCourse, getStudentEnrollments 
} = require('../controllers/apiController');

router.post('/register', registerStudent);
router.post('/login', loginStudent);
router.get('/courses', getCourses);
router.post('/courses', addCourse); // New route to add courses
router.post('/enroll', enrollCourse);
router.get('/enrollments/:studentId', getStudentEnrollments);

module.exports = router;