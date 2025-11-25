// 学生端逻辑

let currentExam = null;
let currentStudent = null;
let currentAnswers = {};
let currentQuestionIndex = 0;
let timer = null;
let timeRemaining = 0;
let isSubmitted = false;

// HTML转义函数
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', function() {
    loadAvailableExams();
    
    // 检查是否有正在进行的考试
    const savedExamId = localStorage.getItem('current_exam_id');
    const savedStudentId = localStorage.getItem('current_student_id');
    
    if (savedExamId && savedStudentId) {
        const exam = getExamById(savedExamId);
        const student = getStudents().find(s => s.id === savedStudentId);
        if (exam && student) {
            currentExam = exam;
            currentStudent = student;
            const scores = getScores(exam.id);
            if (scores[student.id]) {
                // 已提交，显示成绩
                showScoreView(exam, student, scores[student.id]);
            } else {
                // 继续答题
                loadAnswers();
                showExamView();
            }
        }
    }
});

// 加载可用考试
function loadAvailableExams() {
    const exams = getExams();
    const examsDiv = document.getElementById('availableExams');
    
    if (exams.length === 0) {
        examsDiv.innerHTML = '<p>暂无可用考试</p>';
        return;
    }
    
    let html = '';
    exams.forEach(exam => {
        html += `
            <div class="available-exam-item" onclick="selectExam('${exam.id}')">
                <h3>${exam.name}</h3>
                <p>题目数量：${exam.questions.length}道 | 考试时长：${exam.duration}分钟</p>
                <p>创建时间：${new Date(exam.createdAt).toLocaleString('zh-CN')}</p>
            </div>
        `;
    });
    
    examsDiv.innerHTML = html;
}

// 选择考试
function selectExam(examId) {
    const exam = getExamById(examId);
    if (!exam) {
        alert('考试不存在！');
        return;
    }
    
    currentExam = exam;
    
    // 检查是否已提交
    const studentId = document.getElementById('studentIdInput').value.trim();
    if (studentId) {
        const scores = getScores(examId);
        if (scores[studentId]) {
            alert('您已经参加过该考试！');
            return;
        }
    }
}

// 开始考试
function startExam() {
    const studentId = document.getElementById('studentIdInput').value.trim();
    const studentName = document.getElementById('studentNameInput').value.trim();
    
    if (!studentId || !studentName) {
        alert('请输入学号和姓名！');
        return;
    }
    
    if (!currentExam) {
        alert('请先选择考试！');
        return;
    }
    
    // 检查是否已提交
    const scores = getScores(currentExam.id);
    if (scores[studentId]) {
        alert('您已经参加过该考试！');
        return;
    }
    
    // 查找或创建学生信息
    const students = getStudents();
    let student = students.find(s => s.id === studentId);
    if (!student) {
        student = {
            id: studentId,
            name: studentName,
            class: '',
            major: ''
        };
        addStudent(student);
    }
    
    currentStudent = student;
    currentAnswers = {};
    currentQuestionIndex = 0;
    
    // 保存当前考试和学生信息
    localStorage.setItem('current_exam_id', currentExam.id);
    localStorage.setItem('current_student_id', studentId);
    
    // 加载已保存的答案
    loadAnswers();
    
    // 显示考试说明弹窗
    showExamNotice();
}

// 显示考试说明
function showExamNotice() {
    const noticeDiv = document.getElementById('examNoticeModal');
    const titleDiv = document.getElementById('noticeExamTitle');
    const contentDiv = document.getElementById('examNoticeContent');
    
    titleDiv.textContent = currentExam.name;
    contentDiv.innerHTML = `
        <p><strong>考试名称：</strong>${currentExam.name}</p>
        <p><strong>考试时长：</strong>${currentExam.duration}分钟</p>
        <p><strong>题目数量：</strong>${currentExam.questions.length}道</p>
        <p><strong>答题注意事项：</strong></p>
        <ul>
            <li>请在规定时间内完成答题</li>
            <li>答题过程中可以随时切换题目</li>
            <li>答案会自动保存</li>
            <li>提交后将无法修改答案</li>
        </ul>
    `;
    
    noticeDiv.style.display = 'block';
}

// 开始答题
function startAnswering() {
    closeModal('examNoticeModal');
    
    // 初始化倒计时
    timeRemaining = currentExam.duration * 60;
    startTimer();
    
    // 显示答题界面
    showExamView();
    displayQuestion(0);
}

// 显示答题界面
function showExamView() {
    document.getElementById('examSelectionView').style.display = 'none';
    document.getElementById('examView').style.display = 'block';
    document.getElementById('examTitle').textContent = currentExam.name;
    
    // 初始化题目导航
    initQuestionNav();
}

// 初始化题目导航
function initQuestionNav() {
    const navDiv = document.getElementById('questionNavList');
    let html = '';
    
    currentExam.questions.forEach((q, index) => {
        html += `
            <div class="nav-item" id="nav_${index}" onclick="goToQuestion(${index})">
                第${index + 1}题
            </div>
        `;
    });
    
    navDiv.innerHTML = html;
    updateNav();
}

// 更新导航状态
function updateNav() {
    currentExam.questions.forEach((q, index) => {
        const navItem = document.getElementById(`nav_${index}`);
        if (navItem) {
            navItem.classList.remove('active', 'answered');
            if (index === currentQuestionIndex) {
                navItem.classList.add('active');
            }
            if (currentAnswers[q.id]) {
                navItem.classList.add('answered');
            }
        }
    });
    
    // 更新进度
    const answeredCount = Object.keys(currentAnswers).filter(id => currentAnswers[id]).length;
    document.getElementById('progress').textContent = `已完成 ${answeredCount}/${currentExam.questions.length} 题`;
}

// 显示题目
function displayQuestion(index) {
    if (index < 0 || index >= currentExam.questions.length) return;
    
    currentQuestionIndex = index;
    updateNav();
    
    const question = currentExam.questions[index];
    const questionDiv = document.getElementById('questionDisplay');
    const answerDiv = document.getElementById('answerArea');
    
    // 显示题目
    let questionHtml = `
        <div class="question-title">第${index + 1}题：${question.type}</div>
        <div class="question-text">${question.question}</div>
    `;
    
    // 根据题型显示不同内容
    if (question.type === '选择题') {
        questionHtml += '<div class="question-options">';
        ['A', 'B', 'C', 'D'].forEach(opt => {
            if (question.options[opt]) {
                const checked = currentAnswers[question.id] === opt ? 'checked' : '';
                questionHtml += `
                    <div class="option-item">
                        <input type="radio" name="answer_${question.id}" value="${opt}" ${checked}
                               onchange="saveAnswer('${question.id}', '${opt}')">
                        <label>${opt}. ${question.options[opt]}</label>
                    </div>
                `;
            }
        });
        questionHtml += '</div>';
    } else if (question.type === '填空题') {
        // 填空题显示题干（可能包含下划线）
        questionHtml = questionHtml.replace(/_+/g, '<span style="border-bottom: 2px solid #333; min-width: 100px; display: inline-block;">&nbsp;&nbsp;&nbsp;&nbsp;</span>');
    } else if (question.type === '程序阅读题') {
        // 显示代码块
        const codeMatch = question.question.match(/```[\s\S]*?```/);
        if (codeMatch) {
            const code = codeMatch[0].replace(/```/g, '').trim();
            // 从题干中移除代码块标记，单独显示
            const questionText = question.question.replace(/```[\s\S]*?```/g, '').trim();
            questionHtml = `
                <div class="question-title">第${index + 1}题：${question.type}</div>
                <div class="question-text">${questionText}</div>
                <div class="code-block">${escapeHtml(code)}</div>
            `;
        }
    } else if (question.type === '编程题') {
        // 编程题显示完整题干（包含要求、测试用例等）
        // 题干已经包含所有信息，直接显示即可
    }
    
    questionDiv.innerHTML = questionHtml;
    
    // 显示答案输入区域
    let answerHtml = '';
    if (question.type === '选择题') {
        // 选择题已在上面处理
        answerHtml = '';
    } else if (question.type === '填空题') {
        answerHtml = `
            <label>请输入答案：</label>
            <input type="text" id="answer_${question.id}" value="${currentAnswers[question.id] || ''}"
                   oninput="saveAnswer('${question.id}', this.value)" 
                   onchange="saveAnswer('${question.id}', this.value)" 
                   placeholder="请输入答案">
        `;
    } else if (question.type === '程序阅读题') {
        answerHtml = `
            <label>请输入答案：</label>
            <input type="text" id="answer_${question.id}" value="${currentAnswers[question.id] || ''}"
                   oninput="saveAnswer('${question.id}', this.value)"
                   onchange="saveAnswer('${question.id}', this.value)" 
                   placeholder="请输入答案">
        `;
    } else if (question.type === '编程题') {
        answerHtml = `
            <label>请输入代码：</label>
            <textarea id="answer_${question.id}" 
                      oninput="saveAnswer('${question.id}', this.value)"
                      onchange="saveAnswer('${question.id}', this.value)"
                      placeholder="请输入代码">${currentAnswers[question.id] || ''}</textarea>
        `;
    }
    
    answerDiv.innerHTML = answerHtml;
    
    // 更新导航按钮
    document.getElementById('prevBtn').disabled = index === 0;
    document.getElementById('nextBtn').disabled = index === currentExam.questions.length - 1;
}

// 保存答案
function saveAnswer(questionId, answer) {
    currentAnswers[questionId] = answer;
    saveAnswers(currentExam.id, currentStudent.id, currentAnswers);
    updateNav();
}

// 加载答案
function loadAnswers() {
    if (currentExam && currentStudent) {
        currentAnswers = getAnswers(currentExam.id, currentStudent.id);
    }
}

// 上一题
function prevQuestion() {
    if (currentQuestionIndex > 0) {
        displayQuestion(currentQuestionIndex - 1);
    }
}

// 下一题
function nextQuestion() {
    if (currentQuestionIndex < currentExam.questions.length - 1) {
        displayQuestion(currentQuestionIndex + 1);
    }
}

// 跳转到指定题目
function goToQuestion(index) {
    displayQuestion(index);
}

// 开始倒计时
function startTimer() {
    updateTimerDisplay();
    timer = setInterval(() => {
        timeRemaining--;
        updateTimerDisplay();
        
        if (timeRemaining <= 0) {
            clearInterval(timer);
            alert('时间到！系统将自动提交试卷。');
            confirmSubmit();
        }
    }, 1000);
}

// 更新倒计时显示
function updateTimerDisplay() {
    document.getElementById('countdown').textContent = formatTime(timeRemaining);
    
    // 时间不足5分钟时变红
    if (timeRemaining < 300) {
        document.getElementById('countdown').style.color = '#e74c3c';
    }
}

// 提交试卷
function submitExam() {
    if (isSubmitted) return;
    
    // 检查是否所有题目都已作答
    const unanswered = currentExam.questions.filter(q => !currentAnswers[q.id] || currentAnswers[q.id].trim() === '');
    if (unanswered.length > 0) {
        if (!confirm(`还有 ${unanswered.length} 道题未作答，确定要提交吗？`)) {
            return;
        }
    }
    
    document.getElementById('submitConfirmModal').style.display = 'block';
}

// 确认提交
function confirmSubmit() {
    if (isSubmitted) return;
    
    closeModal('submitConfirmModal');
    
    // 停止倒计时
    if (timer) {
        clearInterval(timer);
    }
    
    // 保存答案
    saveAnswers(currentExam.id, currentStudent.id, currentAnswers);
    
    // 判分
    const scoreData = gradeExam(currentExam, currentAnswers, currentStudent.id);
    saveScore(currentExam.id, currentStudent.id, scoreData);
    
    isSubmitted = true;
    
    // 清除保存的考试信息
    localStorage.removeItem('current_exam_id');
    localStorage.removeItem('current_student_id');
    
    // 显示成绩
    showScoreView(currentExam, currentStudent, scoreData);
}

// 显示成绩
function showScoreView(exam, student, scoreData) {
    document.getElementById('examView').style.display = 'none';
    document.getElementById('scoreView').style.display = 'block';
    
    // 显示总分
    const summaryDiv = document.getElementById('scoreSummary');
    summaryDiv.innerHTML = `
        <h3>${student.name} (${student.id})</h3>
        <h2>总分：${scoreData.totalScore} 分</h2>
    `;
    
    // 显示详细成绩
    const detailsDiv = document.getElementById('scoreDetails');
    let detailsHtml = '';
    
    scoreData.questions.forEach((result, index) => {
        const question = exam.questions[index];
        const isCorrect = result.isCorrect;
        const scoreClass = isCorrect ? 'correct' : 'incorrect';
        
        detailsHtml += `
            <div class="score-item ${scoreClass}">
                <h4>第${index + 1}题：${question.type} (${result.score}/${result.maxScore}分)</h4>
                <div class="score-item-detail">
                    <strong>题目：</strong>${question.question}
                </div>
                <div class="score-item-detail">
                    <strong>您的答案：</strong>${result.studentAnswer || '未作答'}
                </div>
                <div class="score-item-detail">
                    <strong>正确答案：</strong>${result.correctAnswer}
                </div>
                <div class="score-item-detail">
                    <strong>得分：</strong>${result.score}分
                </div>
                <div class="score-item-detail">
                    <strong>解析：</strong>${result.explanation}
                </div>
            </div>
        `;
    });
    
    detailsDiv.innerHTML = detailsHtml;
}

// 关闭弹窗
function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// 点击弹窗外部关闭
window.onclick = function(event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
}

