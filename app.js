// 全局变量
let currentTimer = null;
let startTime = null;
let timerInterval = null;
let currentSession = null;
let isPaused = false;
let pausedTime = 0; // 累计暂停时间
let pauseStartTime = null;
let isCountdownMode = false; // 是否为倒计时模式
let countdownDuration = 0; // 倒计时总时长（毫秒）
let countdownEndTime = null; // 倒计时结束时间

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initApp();
});

function initApp() {
    // 绑定表单提交事件
    document.getElementById('startForm').addEventListener('submit', function(e) {
        e.preventDefault();
        startNewSession();
    });
    
    // 绑定导入按钮
    document.getElementById('importTxt').addEventListener('click', importFromTxt);
    
    // 加载历史记录
    loadHistory();
    
    // 更新日期时间显示
    updateDateTime();
    setInterval(updateDateTime, 1000);
}

// 更新日期时间显示
function updateDateTime() {
    const now = new Date();
    const year = now.getFullYear();
    const month = pad(now.getMonth() + 1);
    const day = pad(now.getDate());
    const hours = pad(now.getHours());
    const minutes = pad(now.getMinutes());
    const seconds = pad(now.getSeconds());
    
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const weekday = weekdays[now.getDay()];
    
    const dateTimeStr = `${year}年${month}月${day}日 ${weekday} ${hours}:${minutes}:${seconds}`;
    document.getElementById('currentDateTime').textContent = dateTimeStr;
}

// 切换倒计时输入框显示
function toggleCountdownInput() {
    const timerMode = document.getElementById('timerMode').value;
    const countdownGroup = document.getElementById('countdownGroup');
    
    if (timerMode === 'countdown') {
        countdownGroup.style.display = 'block';
    } else {
        countdownGroup.style.display = 'none';
    }
}

// 开始新的刷题会话
function startNewSession() {
    const module = document.getElementById('module').value;
    const questionCount = parseInt(document.getElementById('questionCount').value);
    const timerMode = document.getElementById('timerMode').value;
    
    if (!module || !questionCount) {
        alert('请填写完整信息！');
        return;
    }
    
    // 检查倒计时模式
    isCountdownMode = (timerMode === 'countdown');
    
    if (isCountdownMode) {
        const countdownMinutes = parseInt(document.getElementById('countdownMinutes').value);
        if (!countdownMinutes || countdownMinutes < 1) {
            alert('请输入有效的倒计时时长！');
            return;
        }
        countdownDuration = countdownMinutes * 60 * 1000; // 转换为毫秒
    }
    
    // 创建新会话
    currentSession = {
        id: Date.now(),
        module: module,
        questionCount: questionCount,
        startTime: new Date().toISOString(),
        endTime: null,
        duration: 0,
        isCountdown: isCountdownMode,
        countdownDuration: isCountdownMode ? countdownDuration : null
    };
    
    // 显示计时界面
    document.getElementById('currentModule').textContent = module;
    document.getElementById('currentCount').textContent = questionCount;
    
    // 显示计时模式
    const modeDisplay = document.getElementById('timerModeDisplay');
    if (isCountdownMode) {
        modeDisplay.textContent = `倒计时模式：${Math.floor(countdownDuration / 60000)} 分钟`;
        modeDisplay.style.color = '#ff9800';
        modeDisplay.style.fontWeight = 'bold';
    } else {
        modeDisplay.textContent = '正计时模式';
        modeDisplay.style.color = '#667eea';
    }
    
    showView('timerView');
    
    // 开始计时
    startTime = Date.now();
    if (isCountdownMode) {
        countdownEndTime = startTime + countdownDuration;
    }
    isPaused = false;
    pausedTime = 0;
    pauseStartTime = null;
    updateTimer();
    timerInterval = setInterval(updateTimer, 1000);
    
    // 重置暂停按钮状态
    const pauseBtn = document.getElementById('pauseBtn');
    pauseBtn.textContent = '⏸ 暂停';
    pauseBtn.classList.remove('btn-success');
    pauseBtn.classList.add('btn-warning');
}

// 更新计时器显示
function updateTimer() {
    if (isPaused) return;
    
    let elapsed, hours, minutes, seconds;
    const timerDisplay = document.getElementById('timerDisplay');
    
    if (isCountdownMode) {
        // 倒计时模式
        const remaining = countdownEndTime - Date.now() + pausedTime;
        
        if (remaining <= 0) {
            // 倒计时结束
            clearInterval(timerInterval);
            timerDisplay.textContent = '00:00:00';
            timerDisplay.style.color = '#f44336';
            
            // 播放提示音（如果浏览器支持）
            playNotificationSound();
            
            alert('⏰ 倒计时结束！');
            
            // 自动完成
            finishTimer();
            return;
        }
        
        hours = Math.floor(remaining / 3600000);
        minutes = Math.floor((remaining % 3600000) / 60000);
        seconds = Math.floor((remaining % 60000) / 1000);
        
        // 最后一分钟变红色提醒
        if (remaining <= 60000) {
            timerDisplay.style.color = '#f44336';
        } else {
            timerDisplay.style.color = '#ff9800';
        }
    } else {
        // 正计时模式
        elapsed = Date.now() - startTime - pausedTime;
        hours = Math.floor(elapsed / 3600000);
        minutes = Math.floor((elapsed % 3600000) / 60000);
        seconds = Math.floor((elapsed % 60000) / 1000);
        timerDisplay.style.color = '#667eea';
    }
    
    timerDisplay.textContent = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

// 播放提示音
function playNotificationSound() {
    try {
        // 使用 Web Audio API 播放简单的提示音
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    } catch (e) {
        console.log('无法播放提示音');
    }
}

// 切换暂停/继续
function togglePause() {
    const pauseBtn = document.getElementById('pauseBtn');
    
    if (isPaused) {
        // 继续计时
        isPaused = false;
        const pauseDuration = Date.now() - pauseStartTime;
        pausedTime += pauseDuration;
        
        // 如果是倒计时模式，需要延长结束时间
        if (isCountdownMode) {
            countdownEndTime += pauseDuration;
        }
        
        pauseStartTime = null;
        pauseBtn.textContent = '⏸ 暂停';
        pauseBtn.classList.remove('btn-success');
        pauseBtn.classList.add('btn-warning');
    } else {
        // 暂停计时
        isPaused = true;
        pauseStartTime = Date.now();
        pauseBtn.textContent = '▶ 继续';
        pauseBtn.classList.remove('btn-warning');
        pauseBtn.classList.add('btn-success');
    }
}

// 数字补零
function pad(num) {
    return num.toString().padStart(2, '0');
}

// 完成计时
function finishTimer() {
    if (!currentSession) return;
    
    clearInterval(timerInterval);
    
    const endTime = Date.now();
    let duration;
    
    if (isCountdownMode) {
        // 倒计时模式：实际用时 = 设定时长 - 剩余时间
        const remaining = Math.max(0, countdownEndTime - endTime + pausedTime);
        duration = countdownDuration - remaining;
    } else {
        // 正计时模式
        duration = endTime - startTime - pausedTime;
    }
    
    currentSession.endTime = new Date().toISOString();
    currentSession.duration = duration;
    
    // 保存到localStorage
    saveSession(currentSession);
    
    let message = `完成！用时：${formatDuration(duration)}`;
    if (isCountdownMode) {
        const remaining = Math.max(0, countdownEndTime - endTime + pausedTime);
        if (remaining > 0) {
            message += `\n剩余时间：${formatDuration(remaining)}`;
        }
    }
    
    alert(message);
    
    // 重置并返回主界面
    resetTimer();
    showMain();
    loadHistory();
}

// 取消计时
function cancelTimer() {
    if (confirm('确定要取消本次刷题吗？')) {
        clearInterval(timerInterval);
        resetTimer();
        showMain();
    }
}

// 重置计时器
function resetTimer() {
    currentSession = null;
    startTime = null;
    timerInterval = null;
    isPaused = false;
    pausedTime = 0;
    pauseStartTime = null;
    isCountdownMode = false;
    countdownDuration = 0;
    countdownEndTime = null;
    const timerDisplay = document.getElementById('timerDisplay');
    timerDisplay.textContent = '00:00:00';
    timerDisplay.style.color = '#667eea';
}

// 保存会话到localStorage
function saveSession(session) {
    let sessions = getSessions();
    sessions.push(session);
    localStorage.setItem('studySessions', JSON.stringify(sessions));
}

// 获取所有会话
function getSessions() {
    const data = localStorage.getItem('studySessions');
    return data ? JSON.parse(data) : [];
}

// 格式化时长
function formatDuration(ms) {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    
    if (hours > 0) {
        return `${hours}小时${minutes}分钟${seconds}秒`;
    } else if (minutes > 0) {
        return `${minutes}分钟${seconds}秒`;
    } else {
        return `${seconds}秒`;
    }
}

// 格式化日期时间
function formatDateTime(isoString) {
    const date = new Date(isoString);
    const year = date.getFullYear();
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    const seconds = pad(date.getSeconds());
    
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

// 显示主界面
function showMain() {
    showView('mainView');
}

// 显示历史记录
function showHistory() {
    showView('historyView');
    loadHistory();
}

// 加载历史记录
function loadHistory() {
    const sessions = getSessions();
    const historyList = document.getElementById('historyList');
    
    if (sessions.length === 0) {
        historyList.innerHTML = '<div class="empty-state"><p>📝 还没有刷题记录</p></div>';
        return;
    }
    
    // 按时间倒序排列
    sessions.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
    
    historyList.innerHTML = sessions.map(session => `
        <div class="history-item">
            <div class="history-item-header">
                <h3>${session.module}</h3>
                <button class="btn-delete" onclick="deleteSession(${session.id})" title="删除此记录">
                    🗑️
                </button>
            </div>
            <p>题目数量：${session.questionCount} 题</p>
            <p>开始时间：${formatDateTime(session.startTime)}</p>
            <p>结束时间：${formatDateTime(session.endTime)}</p>
            <p class="duration">用时：${formatDuration(session.duration)}</p>
            <p>平均每题：${(session.duration / session.questionCount / 60000).toFixed(2)} 分钟</p>
        </div>
    `).join('');
}

// 删除单个会话记录
function deleteSession(sessionId) {
    if (!confirm('确定要删除这条记录吗？')) {
        return;
    }
    
    let sessions = getSessions();
    sessions = sessions.filter(s => s.id !== sessionId);
    localStorage.setItem('studySessions', JSON.stringify(sessions));
    
    loadHistory();
    
    // 如果当前在统计页面，也需要更新
    if (document.getElementById('statisticsView').classList.contains('active')) {
        calculateStatistics();
    }
}

// 显示统计数据
function showStatistics() {
    showView('statisticsView');
    calculateStatistics();
}

// 计算统计数据
function calculateStatistics() {
    const sessions = getSessions();
    
    if (sessions.length === 0) {
        document.getElementById('statisticsContent').innerHTML = 
            '<div class="empty-state"><p>📊 还没有数据可以分析</p></div>';
        return;
    }
    
    // 总体统计
    const totalSessions = sessions.length;
    const totalQuestions = sessions.reduce((sum, s) => sum + s.questionCount, 0);
    const totalTime = sessions.reduce((sum, s) => sum + s.duration, 0);
    
    document.getElementById('totalSessions').textContent = totalSessions;
    document.getElementById('totalQuestions').textContent = totalQuestions;
    document.getElementById('totalTime').textContent = (totalTime / 3600000).toFixed(2) + ' 小时';
    
    // 按模块统计
    const moduleStats = {};
    sessions.forEach(session => {
        if (!moduleStats[session.module]) {
            moduleStats[session.module] = {
                count: 0,
                questions: 0,
                totalTime: 0
            };
        }
        moduleStats[session.module].count++;
        moduleStats[session.module].questions += session.questionCount;
        moduleStats[session.module].totalTime += session.duration;
    });
    
    // 绘制图表
    drawModuleChart(moduleStats);
    drawTimeChart(moduleStats);
}

// 绘制模块统计图表
function drawModuleChart(moduleStats) {
    const ctx = document.getElementById('moduleChart');
    
    // 销毁旧图表
    if (window.moduleChartInstance) {
        window.moduleChartInstance.destroy();
    }
    
    const modules = Object.keys(moduleStats);
    const counts = modules.map(m => moduleStats[m].count);
    const questions = modules.map(m => moduleStats[m].questions);
    
    window.moduleChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: modules,
            datasets: [{
                label: '刷题次数',
                data: counts,
                backgroundColor: 'rgba(102, 126, 234, 0.6)',
                borderColor: 'rgba(102, 126, 234, 1)',
                borderWidth: 2
            }, {
                label: '题目总数',
                data: questions,
                backgroundColor: 'rgba(118, 75, 162, 0.6)',
                borderColor: 'rgba(118, 75, 162, 1)',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// 绘制平均用时图表
function drawTimeChart(moduleStats) {
    const ctx = document.getElementById('timeChart');
    
    // 销毁旧图表
    if (window.timeChartInstance) {
        window.timeChartInstance.destroy();
    }
    
    const modules = Object.keys(moduleStats);
    const avgTimes = modules.map(m => 
        (moduleStats[m].totalTime / moduleStats[m].questions / 60000).toFixed(2)
    );
    
    window.timeChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: modules,
            datasets: [{
                label: '平均用时（分钟/题）',
                data: avgTimes,
                backgroundColor: 'rgba(76, 175, 80, 0.2)',
                borderColor: 'rgba(76, 175, 80, 1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// ==================== TXT 导出/导入功能 ====================

// 导出到 TXT（使用 JSON 格式，方便读写和合并）
function exportToTxt() {
    const sessions = getSessions();
    
    if (sessions.length === 0) {
        alert('没有数据可以导出！');
        return;
    }
    
    // 生成 TXT 内容（JSON 格式）
    const txtContent = JSON.stringify(sessions, null, 2);
    
    // 检测是否为 iOS 设备
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    
    if (isIOS) {
        // iOS 设备：使用 Web Share API 或显示文本供复制
        if (navigator.share) {
            // 创建临时文件用于分享
            const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
            const file = new File([blob], `刷题记录_${new Date().toISOString().split('T')[0]}.txt`, { type: 'text/plain' });
            
            navigator.share({
                files: [file],
                title: '刷题记录导出',
                text: '导出的刷题记录数据'
            }).then(() => {
                alert('导出成功！请选择保存位置');
            }).catch((error) => {
                // 如果分享失败，显示文本供复制
                showTextForCopy(txtContent);
            });
        } else {
            // 不支持 Web Share API，显示文本供复制
            showTextForCopy(txtContent);
        }
    } else {
        // 非 iOS 设备：使用传统下载方式
        const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `刷题记录_${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        alert('导出成功！文件已保存为 TXT 格式');
    }
}

// 显示文本供用户复制（iOS 备用方案）
function showTextForCopy(text) {
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.8);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
    `;
    
    const content = document.createElement('div');
    content.style.cssText = `
        background: white;
        padding: 20px;
        border-radius: 10px;
        max-width: 90%;
        max-height: 80%;
        overflow: auto;
    `;
    
    const title = document.createElement('h3');
    title.textContent = '导出数据（请复制以下内容）';
    title.style.marginTop = '0';
    
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.cssText = `
        width: 100%;
        min-height: 300px;
        font-family: monospace;
        font-size: 12px;
        padding: 10px;
        border: 1px solid #ddd;
        border-radius: 5px;
        margin: 10px 0;
    `;
    textarea.readOnly = true;
    
    const buttonGroup = document.createElement('div');
    buttonGroup.style.cssText = 'display: flex; gap: 10px; justify-content: flex-end;';
    
    const copyBtn = document.createElement('button');
    copyBtn.textContent = '复制到剪贴板';
    copyBtn.className = 'btn btn-primary';
    copyBtn.onclick = () => {
        textarea.select();
        document.execCommand('copy');
        alert('已复制到剪贴板！请粘贴到文本文件中保存');
    };
    
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '关闭';
    closeBtn.className = 'btn btn-secondary';
    closeBtn.onclick = () => document.body.removeChild(modal);
    
    buttonGroup.appendChild(copyBtn);
    buttonGroup.appendChild(closeBtn);
    
    content.appendChild(title);
    content.appendChild(textarea);
    content.appendChild(buttonGroup);
    modal.appendChild(content);
    document.body.appendChild(modal);
    
    // 自动选中文本
    textarea.select();
}

// 从 TXT 导入数据（支持合并）
function importFromTxt() {
    // 检测是否为 iOS 设备
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    
    if (isIOS) {
        // iOS 设备：显示文本框让用户粘贴内容
        showImportModal();
    } else {
        // 非 iOS 设备：使用文件选择器
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.txt';
        
        input.onchange = function(e) {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = function(event) {
                processImportedData(event.target.result);
            };
            
            reader.readAsText(file);
        };
        
        input.click();
    }
}

// 显示导入模态框（iOS 专用）
function showImportModal() {
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.8);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
    `;
    
    const content = document.createElement('div');
    content.style.cssText = `
        background: white;
        padding: 20px;
        border-radius: 10px;
        max-width: 90%;
        max-height: 80%;
        overflow: auto;
    `;
    
    const title = document.createElement('h3');
    title.textContent = '导入数据（请粘贴导出的内容）';
    title.style.marginTop = '0';
    
    const textarea = document.createElement('textarea');
    textarea.placeholder = '请粘贴从导出功能获得的 JSON 数据...';
    textarea.style.cssText = `
        width: 100%;
        min-height: 300px;
        font-family: monospace;
        font-size: 12px;
        padding: 10px;
        border: 1px solid #ddd;
        border-radius: 5px;
        margin: 10px 0;
    `;
    
    const buttonGroup = document.createElement('div');
    buttonGroup.style.cssText = 'display: flex; gap: 10px; justify-content: flex-end;';
    
    const importBtn = document.createElement('button');
    importBtn.textContent = '导入';
    importBtn.className = 'btn btn-primary';
    importBtn.onclick = () => {
        const data = textarea.value.trim();
        if (!data) {
            alert('请先粘贴数据！');
            return;
        }
        processImportedData(data);
        document.body.removeChild(modal);
    };
    
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '取消';
    closeBtn.className = 'btn btn-secondary';
    closeBtn.onclick = () => document.body.removeChild(modal);
    
    buttonGroup.appendChild(importBtn);
    buttonGroup.appendChild(closeBtn);
    
    content.appendChild(title);
    content.appendChild(textarea);
    content.appendChild(buttonGroup);
    modal.appendChild(content);
    document.body.appendChild(modal);
}

// 处理导入的数据（通用函数）
function processImportedData(dataString) {
    try {
        // 解析导入的数据
        const importedSessions = JSON.parse(dataString);
        
        if (!Array.isArray(importedSessions)) {
            alert('文件格式错误！请选择正确的刷题记录文件');
            return;
        }
        
        // 获取当前数据
        const currentSessions = getSessions();
        
        // 合并数据（去重：根据 id 去重）
        const existingIds = new Set(currentSessions.map(s => s.id));
        const newSessions = importedSessions.filter(s => !existingIds.has(s.id));
        
        if (newSessions.length === 0) {
            alert('没有新数据需要导入（所有记录已存在）');
            return;
        }
        
        // 合并并保存
        const mergedSessions = [...currentSessions, ...newSessions];
        localStorage.setItem('studySessions', JSON.stringify(mergedSessions));
        
        alert(`导入成功！新增 ${newSessions.length} 条记录`);
        loadHistory();
        
    } catch (error) {
        alert('数据解析失败！请确保粘贴的是正确的导出数据格式');
        console.error(error);
    }
}

// 清空历史记录
function clearHistory() {
    if (confirm('确定要清空所有历史记录吗？此操作不可恢复！\n\n建议先导出备份再清空')) {
        localStorage.removeItem('studySessions');
        loadHistory();
        alert('历史记录已清空！');
    }
}

// 切换视图
function showView(viewId) {
    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active');
    });
    document.getElementById(viewId).classList.add('active');
}