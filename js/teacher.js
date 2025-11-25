// 教师端逻辑

let currentQuestionBank = [];
let currentExamId = null;

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', function() {
    loadQuestionBank();
    loadStudents();
    loadExams();
    
    // 绑定文件上传事件
    document.getElementById('studentFileInput').addEventListener('change', handleStudentFileUpload);
    document.getElementById('questionBankInput').addEventListener('change', handleQuestionBankUpload);
});

// 加载题库
function loadQuestionBank() {
    currentQuestionBank = getQuestionBank();
    updateQuestionBankStatus();
}

// 更新题库状态显示
function updateQuestionBankStatus() {
    const statusDiv = document.getElementById('questionBankStatus');
    if (currentQuestionBank.length > 0) {
        const typeCount = {};
        currentQuestionBank.forEach(q => {
            typeCount[q.type] = (typeCount[q.type] || 0) + 1;
        });
        let statusText = `已加载 ${currentQuestionBank.length} 道题目：`;
        Object.keys(typeCount).forEach(type => {
            statusText += ` ${type} ${typeCount[type]}道`;
        });
        statusDiv.textContent = statusText;
        statusDiv.style.color = '#27ae60';
    } else {
        statusDiv.textContent = '未加载题库文件，请先加载题库.txt文件';
        statusDiv.style.color = '#e74c3c';
    }
}

// 处理题库文件上传
function handleQuestionBankUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const questions = parseQuestionBank(e.target.result);
            saveQuestionBank(questions);
            currentQuestionBank = questions;
            updateQuestionBankStatus();
            alert(`成功加载 ${questions.length} 道题目！`);
        } catch (error) {
            alert('解析题库文件失败：' + error.message);
        }
    };
    reader.readAsText(file, 'UTF-8');
}

// 处理学生信息文件上传
function handleStudentFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const students = parseStudentFile(e.target.result);
            const existingStudents = getStudents();
            
            // 合并学生（不重复添加）
            students.forEach(student => {
                addStudent(student);
            });
            
            loadStudents();
            alert(`成功导入 ${students.length} 名学生！`);
        } catch (error) {
            alert('解析学生信息文件失败：' + error.message);
        }
    };
    reader.readAsText(file, 'UTF-8');
}

// 加载学生列表
function loadStudents() {
    const students = getStudents();
    const studentListDiv = document.getElementById('studentList');
    
    if (students.length === 0) {
        studentListDiv.innerHTML = '<p>暂无学生信息</p>';
        return;
    }
    
    let html = '<h3>学生列表（共 ' + students.length + ' 人）</h3>';
    students.forEach(student => {
        html += `
            <div class="student-item">
                <div>
                    <strong>${student.name}</strong> (${student.id}) - ${student.class} - ${student.major}
                </div>
            </div>
        `;
    });
    
    studentListDiv.innerHTML = html;
}

// 加载考试列表
function loadExams() {
    const exams = getExams();
    const examListDiv = document.getElementById('examList');
    
    if (exams.length === 0) {
        examListDiv.innerHTML = '<p>暂无考试</p>';
        return;
    }
    
    let html = '';
    exams.forEach(exam => {
        const status = getExamStatus(exam.id);
        const classes = getExamClasses(exam.id);
        const statusText = status === 'submitted' ? '已交卷' : '未交卷';
        const statusClass = status === 'submitted' ? 'submitted' : 'pending';
        
        html += `
            <div class="exam-item">
                <div class="exam-item-info">
                    <h3>${exam.name}</h3>
                    <p>参与班级：${classes.length > 0 ? classes.join('、') : '暂无'}</p>
                    <p>创建时间：${new Date(exam.createdAt).toLocaleString('zh-CN')}</p>
                    <span class="exam-status ${statusClass}">${statusText}</span>
                </div>
                <div class="exam-item-actions">
                    <button class="btn btn-primary" onclick="viewScores('${exam.id}')">查看成绩</button>
                    <button class="btn btn-danger" onclick="deleteExam('${exam.id}')">删除</button>
                </div>
            </div>
        `;
    });
    
    examListDiv.innerHTML = html;
}

// 显示学生信息格式要求
function showStudentFormat() {
    document.getElementById('studentFormatModal').style.display = 'block';
}

// 显示创建考试弹窗
function showCreateExamModal() {
    if (currentQuestionBank.length === 0) {
        alert('请先加载题库文件！');
        return;
    }
    
    // 按题型分组
    const questionsByType = {};
    currentQuestionBank.forEach(q => {
        if (!questionsByType[q.type]) {
            questionsByType[q.type] = [];
        }
        questionsByType[q.type].push(q);
    });
    
    // 显示题目选择界面
    const selectionDiv = document.getElementById('questionSelection');
    let html = '';
    
    const requiredTypes = ['选择题', '填空题', '程序阅读题', '编程题'];
    requiredTypes.forEach(type => {
        const questions = questionsByType[type] || [];
        html += `
            <div class="question-type-group">
                <h3>${type}（必须选择1道）</h3>
        `;
        
        if (questions.length === 0) {
            html += `<p style="color: #e74c3c;">该题型暂无题目</p>`;
        } else {
            questions.forEach(q => {
                html += `
                    <div class="question-item" onclick="toggleQuestionSelection(this, '${q.id}')">
                        <div class="question-header">
                            <input type="checkbox" name="question_${type}" value="${q.id}" 
                                   onchange="handleQuestionCheckbox(this, '${type}')">
                            <span class="question-id">${q.id}</span>
                        </div>
                        <div class="question-content">${q.question}</div>
                        <div class="question-meta">分值：${q.score}分</div>
                    </div>
                `;
            });
        }
        
        html += `</div>`;
    });
    
    selectionDiv.innerHTML = html;
    document.getElementById('examNameInput').value = '';
    document.getElementById('createExamModal').style.display = 'block';
}

// 切换题目选择
function toggleQuestionSelection(element, questionId) {
    const checkbox = element.querySelector('input[type="checkbox"]');
    if (checkbox) {
        checkbox.checked = !checkbox.checked;
        handleQuestionCheckbox(checkbox, checkbox.name.split('_')[1]);
    }
}

// 处理题目复选框
function handleQuestionCheckbox(checkbox, type) {
    // 确保每种题型只能选择一个
    const typeCheckboxes = document.querySelectorAll(`input[name="question_${type}"]`);
    typeCheckboxes.forEach(cb => {
        if (cb !== checkbox) {
            cb.checked = false;
            cb.closest('.question-item').classList.remove('selected');
        }
    });
    
    // 更新选中样式
    if (checkbox.checked) {
        checkbox.closest('.question-item').classList.add('selected');
    } else {
        checkbox.closest('.question-item').classList.remove('selected');
    }
}

// 创建考试
function createExam() {
    const examName = document.getElementById('examNameInput').value.trim();
    if (!examName) {
        alert('请输入考试名称！');
        return;
    }
    
    // 收集选中的题目
    const selectedQuestions = [];
    const requiredTypes = ['选择题', '填空题', '程序阅读题', '编程题'];
    
    for (const type of requiredTypes) {
        const checkbox = document.querySelector(`input[name="question_${type}"]:checked`);
        if (!checkbox) {
            alert(`请选择${type}！`);
            return;
        }
        
        const questionId = checkbox.value;
        const question = currentQuestionBank.find(q => q.id === questionId);
        if (question) {
            selectedQuestions.push(question);
        }
    }
    
    // 创建考试
    const exam = {
        name: examName,
        questions: selectedQuestions,
        duration: 60 // 60分钟
    };
    
    addExam(exam);
    loadExams();
    closeModal('createExamModal');
    alert('考试创建成功！');
}

// 查看成绩
function viewScores(examId) {
    currentExamId = examId;
    const exam = getExamById(examId);
    if (!exam) {
        alert('考试不存在！');
        return;
    }
    
    const students = getStudents();
    const scores = getScores(examId);
    
    // 构建成绩数据
    const scoreData = [];
    students.forEach(student => {
        const score = scores[student.id];
        if (score) {
            scoreData.push({
                student: student,
                score: score
            });
        }
    });
    
    // 显示成绩
    displayScores(exam, scoreData);
    document.getElementById('scoreModal').style.display = 'block';
}

// 显示成绩
function displayScores(exam, scoreData) {
    document.getElementById('scoreModalTitle').textContent = exam.name + ' - 成绩统计';
    
    // 统计信息
    const statsDiv = document.getElementById('scoreStats');
    if (scoreData.length === 0) {
        statsDiv.innerHTML = '<p>暂无成绩数据</p>';
        document.getElementById('scoreTable').innerHTML = '';
        return;
    }
    
    let totalScore = 0;
    let maxScore = 0;
    let minScore = Infinity;
    const typeScores = {
        '选择题': [],
        '填空题': [],
        '程序阅读题': [],
        '编程题': []
    };
    
    scoreData.forEach(item => {
        const score = item.score.totalScore;
        totalScore += score;
        maxScore = Math.max(maxScore, score);
        minScore = Math.min(minScore, score);
        
        item.score.questions.forEach(q => {
            if (typeScores[q.questionType]) {
                typeScores[q.questionType].push(q.score);
            }
        });
    });
    
    const avgScore = (totalScore / scoreData.length).toFixed(2);
    const passCount = scoreData.filter(item => item.score.totalScore >= 60).length;
    const passRate = ((passCount / scoreData.length) * 100).toFixed(2);
    
    let statsHtml = `
        <p><strong>参考人数：</strong>${scoreData.length}</p>
        <p><strong>平均分：</strong>${avgScore}</p>
        <p><strong>最高分：</strong>${maxScore}</p>
        <p><strong>最低分：</strong>${minScore === Infinity ? 0 : minScore}</p>
        <p><strong>及格率：</strong>${passRate}% (60分为及格线)</p>
    `;
    
    // 各题型平均分
    Object.keys(typeScores).forEach(type => {
        if (typeScores[type].length > 0) {
            const avg = (typeScores[type].reduce((a, b) => a + b, 0) / typeScores[type].length).toFixed(2);
            statsHtml += `<p><strong>${type}平均分：</strong>${avg}</p>`;
        }
    });
    
    statsDiv.innerHTML = statsHtml;
    
    // 成绩表格
    const tableDiv = document.getElementById('scoreTable');
    let tableHtml = `
        <table class="score-table">
            <thead>
                <tr>
                    <th>学号</th>
                    <th>姓名</th>
                    <th>班级</th>
                    <th>专业</th>
                    <th>选择题得分</th>
                    <th>填空题得分</th>
                    <th>程序阅读题得分</th>
                    <th>编程题得分</th>
                    <th>总分</th>
    `;
    
    // 添加题目结果列
    exam.questions.forEach(q => {
        tableHtml += `<th>${q.id}结果</th>`;
    });
    
    tableHtml += `</tr></thead><tbody>`;
    
    scoreData.forEach(item => {
        const student = item.student;
        const score = item.score;
        
        const typeScores = {
            '选择题': 0,
            '填空题': 0,
            '程序阅读题': 0,
            '编程题': 0
        };
        
        score.questions.forEach(q => {
            typeScores[q.questionType] += q.score;
        });
        
        tableHtml += `<tr>
            <td>${student.id}</td>
            <td>${student.name}</td>
            <td>${student.class}</td>
            <td>${student.major}</td>
            <td>${typeScores['选择题']}</td>
            <td>${typeScores['填空题']}</td>
            <td>${typeScores['程序阅读题']}</td>
            <td>${typeScores['编程题']}</td>
            <td>${score.totalScore}</td>
        `;
        
        score.questions.forEach(q => {
            const result = q.isCorrect ? '正确' : (q.questionType === '编程题' && q.score > 0 ? '部分正确' : '错误');
            tableHtml += `<td>${result}</td>`;
        });
        
        tableHtml += `</tr>`;
    });
    
    tableHtml += `</tbody></table>`;
    tableDiv.innerHTML = tableHtml;
}

// 导出Excel
function exportToExcel() {
    if (!currentExamId) return;
    
    const exam = getExamById(currentExamId);
    if (!exam) return;
    
    const students = getStudents();
    const scores = getScores(currentExamId);
    
    const scoreData = [];
    students.forEach(student => {
        const score = scores[student.id];
        if (score) {
            scoreData.push({
                student: student,
                score: score
            });
        }
    });
    
    // 构建Excel数据
    const excelData = [];
    
    // 表头
    const header = ['学号', '姓名', '班级', '专业', '选择题得分', '填空题得分', '程序阅读题得分', '编程题得分', '总分'];
    exam.questions.forEach(q => {
        header.push(q.id + '结果');
    });
    excelData.push(header);
    
    // 数据行
    scoreData.forEach(item => {
        const student = item.student;
        const score = item.score;
        
        const typeScores = {
            '选择题': 0,
            '填空题': 0,
            '程序阅读题': 0,
            '编程题': 0
        };
        
        score.questions.forEach(q => {
            typeScores[q.questionType] += q.score;
        });
        
        const row = [
            student.id,
            student.name,
            student.class,
            student.major,
            typeScores['选择题'],
            typeScores['填空题'],
            typeScores['程序阅读题'],
            typeScores['编程题'],
            score.totalScore
        ];
        
        score.questions.forEach(q => {
            const result = q.isCorrect ? '正确' : (q.questionType === '编程题' && q.score > 0 ? '部分正确' : '错误');
            row.push(result);
        });
        
        excelData.push(row);
    });
    
    // 创建工作簿
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(excelData);
    XLSX.utils.book_append_sheet(wb, ws, '成绩表');
    
    // 下载
    XLSX.writeFile(wb, exam.name + '_成绩.xlsx');
}

// 删除考试
function deleteExam(examId) {
    if (!confirm('确定要删除这个考试吗？删除后无法恢复！')) {
        return;
    }
    
    const exams = getExams();
    const filtered = exams.filter(e => e.id !== examId);
    saveExams(filtered);
    loadExams();
    alert('删除成功！');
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

