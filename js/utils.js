// 工具函数库

// 存储键名
const STORAGE_KEYS = {
    STUDENTS: 'exam_students',
    QUESTION_BANK: 'exam_question_bank',
    EXAMS: 'exam_exams',
    ANSWERS: 'exam_answers',
    SCORES: 'exam_scores'
};

// 默认学生
const DEFAULT_STUDENT = {
    id: '2021001',
    name: '张三',
    class: '233',
    major: '软工'
};

// 初始化默认学生
function initDefaultStudent() {
    let students = getStudents();
    const defaultExists = students.some(s => s.id === DEFAULT_STUDENT.id);
    if (!defaultExists) {
        students.push(DEFAULT_STUDENT);
        saveStudents(students);
    }
}

// 学生管理
function getStudents() {
    const data = localStorage.getItem(STORAGE_KEYS.STUDENTS);
    if (data) {
        return JSON.parse(data);
    }
    return [DEFAULT_STUDENT];
}

function saveStudents(students) {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
}

function addStudent(student) {
    const students = getStudents();
    const exists = students.find(s => s.id === student.id);
    if (!exists) {
        students.push(student);
        saveStudents(students);
    }
}

// 题库管理
function getQuestionBank() {
    const data = localStorage.getItem(STORAGE_KEYS.QUESTION_BANK);
    return data ? JSON.parse(data) : [];
}

function saveQuestionBank(questions) {
    localStorage.setItem(STORAGE_KEYS.QUESTION_BANK, JSON.stringify(questions));
}

// 解析题库文件
function parseQuestionBank(text) {
    const questions = [];
    const lines = text.split('\n');
    let currentQuestion = null;
    let currentType = null;
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        if (!line) continue;
        
        // 检测题目类型
        if (line.startsWith('[题目类型:')) {
            if (currentQuestion) {
                questions.push(currentQuestion);
            }
            const typeMatch = line.match(/\[题目类型:(.+?)\]/);
            if (typeMatch) {
                currentType = typeMatch[1].trim();
                currentQuestion = {
                    type: currentType,
                    id: '',
                    question: '',
                    options: {},
                    answer: '',
                    score: 0,
                    explanation: ''
                };
            }
            continue;
        }
        
        if (!currentQuestion) continue;
        
        // 解析题目信息
        if (line.startsWith('题目ID:')) {
            currentQuestion.id = line.replace('题目ID:', '').trim();
        } else if (line.startsWith('题干:')) {
            currentQuestion.question = line.replace('题干:', '').trim();
        } else if (line.startsWith('选项A:')) {
            currentQuestion.options.A = line.replace('选项A:', '').trim();
        } else if (line.startsWith('选项B:')) {
            currentQuestion.options.B = line.replace('选项B:', '').trim();
        } else if (line.startsWith('选项C:')) {
            currentQuestion.options.C = line.replace('选项C:', '').trim();
        } else if (line.startsWith('选项D:')) {
            currentQuestion.options.D = line.replace('选项D:', '').trim();
        } else if (line.startsWith('正确答案:')) {
            currentQuestion.answer = line.replace('正确答案:', '').trim();
        } else if (line.startsWith('分值:')) {
            const score = parseInt(line.replace('分值:', '').trim());
            currentQuestion.score = isNaN(score) ? 0 : score;
        } else if (line.startsWith('解析:')) {
            currentQuestion.explanation = line.replace('解析:', '').trim();
        } else if (currentQuestion.explanation === '' && line) {
            // 解析可能有多行
            currentQuestion.explanation += (currentQuestion.explanation ? '\n' : '') + line;
        }
    }
    
    // 添加最后一个题目
    if (currentQuestion) {
        questions.push(currentQuestion);
    }
    
    return questions;
}

// 解析学生信息文件
function parseStudentFile(text) {
    const students = [];
    const lines = text.split('\n');
    
    if (lines.length < 2) {
        throw new Error('文件格式错误：至少需要表头和一行数据');
    }
    
    // 检查表头
    const header = lines[0].trim();
    if (header !== '学号,姓名,班级,专业') {
        throw new Error('文件格式错误：第一行必须是表头"学号,姓名,班级,专业"');
    }
    
    // 解析数据行
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const parts = line.split(',');
        if (parts.length !== 4) {
            continue; // 跳过格式不正确的行
        }
        
        students.push({
            id: parts[0].trim(),
            name: parts[1].trim(),
            class: parts[2].trim(),
            major: parts[3].trim()
        });
    }
    
    return students;
}

// 考试管理
function getExams() {
    const data = localStorage.getItem(STORAGE_KEYS.EXAMS);
    return data ? JSON.parse(data) : [];
}

function saveExams(exams) {
    localStorage.setItem(STORAGE_KEYS.EXAMS, JSON.stringify(exams));
}

function addExam(exam) {
    const exams = getExams();
    exam.id = Date.now().toString();
    exam.createdAt = new Date().toISOString();
    exam.status = 'pending';
    exams.push(exam);
    saveExams(exams);
    return exam;
}

function getExamById(examId) {
    const exams = getExams();
    return exams.find(e => e.id === examId);
}

// 答案管理
function getAnswers(examId, studentId) {
    const key = `${STORAGE_KEYS.ANSWERS}_${examId}_${studentId}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : {};
}

function saveAnswers(examId, studentId, answers) {
    const key = `${STORAGE_KEYS.ANSWERS}_${examId}_${studentId}`;
    localStorage.setItem(key, JSON.stringify(answers));
}

// 成绩管理
function getScores(examId) {
    const key = `${STORAGE_KEYS.SCORES}_${examId}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : {};
}

function saveScore(examId, studentId, scoreData) {
    const key = `${STORAGE_KEYS.SCORES}_${examId}`;
    const scores = getScores(examId);
    scores[studentId] = scoreData;
    localStorage.setItem(key, JSON.stringify(scores));
}

// 判分函数
function gradeExam(exam, answers, studentId) {
    const scoreData = {
        studentId: studentId,
        questions: [],
        totalScore: 0,
        gradedAt: new Date().toISOString()
    };
    
    exam.questions.forEach((question, index) => {
        const studentAnswer = answers[question.id] || '';
        const result = gradeQuestion(question, studentAnswer);
        scoreData.questions.push(result);
        scoreData.totalScore += result.score;
    });
    
    return scoreData;
}

// 判分单个题目
function gradeQuestion(question, studentAnswer) {
    const result = {
        questionId: question.id,
        questionType: question.type,
        studentAnswer: studentAnswer,
        correctAnswer: question.answer,
        score: 0,
        maxScore: question.score,
        isCorrect: false,
        explanation: question.explanation
    };
    
    switch (question.type) {
        case '选择题':
            result.isCorrect = studentAnswer.trim().toUpperCase() === question.answer.trim().toUpperCase();
            result.score = result.isCorrect ? question.score : 0;
            break;
            
        case '填空题':
            const normalizedStudent = studentAnswer.trim().toLowerCase();
            const normalizedCorrect = question.answer.trim().toLowerCase();
            result.isCorrect = normalizedStudent === normalizedCorrect;
            result.score = result.isCorrect ? question.score : 0;
            break;
            
        case '程序阅读题':
            result.isCorrect = studentAnswer.trim() === question.answer.trim();
            result.score = result.isCorrect ? question.score : 0;
            break;
            
        case '编程题':
            // 部分匹配给分
            result.score = gradeProgrammingQuestion(studentAnswer, question.answer, question.score);
            result.isCorrect = result.score === question.score;
            break;
    }
    
    return result;
}

// 编程题判分（部分匹配）
function gradeProgrammingQuestion(studentCode, correctAnswer, maxScore) {
    let score = 0;
    const code = studentCode.toLowerCase();
    
    // 检查函数名（30%）
    if (code.includes('calculatearea')) {
        score += maxScore * 0.3;
    }
    
    // 检查return语句（30%）
    if (code.includes('return')) {
        score += maxScore * 0.3;
    }
    
    // 检查乘法运算（20%）
    if (code.includes('*')) {
        score += maxScore * 0.2;
    }
    
    // 检查参数名（20%）
    if (code.includes('width') || code.includes('height')) {
        score += maxScore * 0.2;
    }
    
    // 四舍五入取整
    return Math.round(score);
}

// 获取考试状态
function getExamStatus(examId) {
    const exam = getExamById(examId);
    if (!exam) return 'unknown';
    
    const students = getStudents();
    const scores = getScores(examId);
    
    // 检查所有学生是否都已提交
    let allSubmitted = true;
    for (const student of students) {
        if (!scores[student.id]) {
            allSubmitted = false;
            break;
        }
    }
    
    return allSubmitted ? 'submitted' : 'pending';
}

// 获取参与考试的班级列表
function getExamClasses(examId) {
    const exam = getExamById(examId);
    if (!exam) return [];
    
    const students = getStudents();
    const classes = new Set();
    
    students.forEach(student => {
        const scores = getScores(examId);
        if (scores[student.id]) {
            classes.add(student.class);
        }
    });
    
    return Array.from(classes);
}

// 格式化时间
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// 初始化
initDefaultStudent();


