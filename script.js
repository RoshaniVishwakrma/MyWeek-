
const days = [
    "Monday", "Tuesday", "Wednesday", "Thursday",
    "Friday", "Saturday", "Sunday"
];

let tasks = JSON.parse(localStorage.getItem("myWeekTasks")) || [];
let editingTaskId = null;

const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");
const taskDate = document.getElementById("taskDate");

// Date helpers
function dateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function todayString() {
    return dateString(new Date());
}

function todayName() {
    return days[(new Date().getDay() + 6) % 7];
}

function saveTasks() {
    localStorage.setItem("myWeekTasks", JSON.stringify(tasks));
}

function getTaskDate(task) {
    if (task.repeatType === "once") {
        return task.taskDate;
    }

    const today = new Date();
    const currentDay = (today.getDay() + 6) % 7;
    const targetDay = days.indexOf(task.day);
    const difference = targetDay - currentDay;

    const nextDate = new Date(today);
    nextDate.setDate(today.getDate() + difference);

    return dateString(nextDate);
}

function isTaskForDate(task, date) {
    if (task.repeatType === "once") {
        return task.taskDate === date;
    }

    const selectedDate = new Date(date + "T12:00:00");
    const dayName = days[(selectedDate.getDay() + 6) % 7];

    return task.day === dayName;
}

function taskStatus(task, date) {
    const key = date;

    if (task.completedDates && task.completedDates.includes(key)) {
        return "completed";
    }

    const taskDateTime = new Date(`${date}T${task.startTime}`);
    const now = new Date();

    if (taskDateTime < now) {
        return "missed";
    }

    return "pending";
}

// Modal controls
function openModal(task = null) {
    taskForm.reset();
    editingTaskId = null;

    document.getElementById("modalTitle").textContent =
        task ? "Edit Task" : "Add New Task";

    document.getElementById("saveTaskBtn").textContent =
        task ? "Update Task" : "Save Task";

    if (task) {
        editingTaskId = task.id;

        document.getElementById("taskName").value = task.name;
        document.getElementById("taskDay").value = task.day;
        document.getElementById("startTime").value = task.startTime;
        document.getElementById("endTime").value = task.endTime || "";
        document.getElementById("repeatType").value = task.repeatType;
        document.getElementById("taskDate").value = task.taskDate || "";
        document.getElementById("reminderTime").value = task.reminderTime;
    }

    taskModal.classList.add("show");
}

function closeModal() {
    taskModal.classList.remove("show");
    taskForm.reset();
    editingTaskId = null;
}

document.getElementById("addTaskBtn").addEventListener("click", () => {
    openModal();
});

document.getElementById("cancelBtn").addEventListener("click", closeModal);

taskModal.addEventListener("click", (event) => {
    if (event.target === taskModal) {
        closeModal();
    }
});

// Add or update task
taskForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = document.getElementById("taskName").value.trim();
    const day = document.getElementById("taskDay").value;
    const startTime = document.getElementById("startTime").value;
    const endTime = document.getElementById("endTime").value;
    const repeatType = document.getElementById("repeatType").value;
    const selectedDate = taskDate.value;
    const reminderTime = Number(
        document.getElementById("reminderTime").value
    );

    if (!name || !day || !startTime) {
        alert("Please fill in all required fields.");
        return;
    }

    if (endTime && endTime <= startTime) {
        alert("End time must be later than start time.");
        return;
    }

    if (repeatType === "once" && !selectedDate) {
        alert("Please select a date for your one-time task.");
        return;
    }

    if (repeatType === "once" && selectedDate < todayString()) {
        alert("Please select today or a future date.");
        return;
    }

    const taskData = {
        id: editingTaskId || Date.now().toString(),
        name,
        day,
        startTime,
        endTime,
        repeatType,
        taskDate: repeatType === "once" ? selectedDate : "",
        reminderTime,
        completedDates: editingTaskId
            ? (tasks.find(task => task.id === editingTaskId)?.completedDates || [])
            : []
    };

    if (editingTaskId) {
        tasks = tasks.map(task =>
            task.id === editingTaskId ? taskData : task
        );
    } else {
        tasks.push(taskData);
    }

    saveTasks();
    renderApp();
    closeModal();
});

// Task actions
function toggleComplete(id, date) {
    tasks = tasks.map(task => {
        if (task.id === id) {
            task.completedDates = task.completedDates || [];

            if (task.completedDates.includes(date)) {
                task.completedDates = task.completedDates.filter(
                    item => item !== date
                );
            } else {
                task.completedDates.push(date);
            }
        }

        return task;
    });

    saveTasks();
    renderApp();
}

function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    tasks = tasks.filter(task => task.id !== id);
    saveTasks();
    renderApp();
}

function createTaskCard(task, date) {
    const status = taskStatus(task, date);
    const card = document.createElement("div");

    card.className = "task-card";
    if (status === "completed") card.classList.add("completed");

    const details = document.createElement("div");

    const heading = document.createElement("h4");
    heading.textContent = task.name;

    const info = document.createElement("p");
    info.textContent =
        `${task.startTime}${task.endTime ? " - " + task.endTime : ""} | ` +
        `${task.repeatType === "weekly" ? "Weekly" : "One-time"} | ${status}`;

    details.append(heading, info);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const completeBtn = document.createElement("button");
    completeBtn.textContent =
        status === "completed" ? "Undo" : "Complete";

    completeBtn.addEventListener("click", () => {
        toggleComplete(task.id, date);
    });

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => openModal(task));

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    actions.append(completeBtn, editBtn, deleteBtn);
    card.append(details, actions);

    return card;
}

// Dashboard
function renderDashboard() {
    const today = todayString();
    const todaysTasks = tasks
        .filter(task => isTaskForDate(task, today))
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const completed = todaysTasks.filter(
        task => taskStatus(task, today) === "completed"
    ).length;

    const missed = todaysTasks.filter(
        task => taskStatus(task, today) === "missed"
    ).length;

    const pending = todaysTasks.filter(
        task => taskStatus(task, today) === "pending"
    ).length;

    document.getElementById("totalTasks").textContent = todaysTasks.length;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("missedTasks").textContent = missed;

    const progress = todaysTasks.length
        ? Math.round((completed / todaysTasks.length) * 100)
        : 0;

    document.getElementById("progressFill").style.width = `${progress}%`;
    document.getElementById("progressText").textContent =
        `${progress}% completed today`;

    const todayContainer = document.getElementById("todayTasks");
    todayContainer.innerHTML = "";

    if (todaysTasks.length === 0) {
        todayContainer.innerHTML =
            '<p class="empty-message">No tasks planned for today. Enjoy your free time!</p>';
    } else {
        todaysTasks.forEach(task => {
            todayContainer.appendChild(createTaskCard(task, today));
        });
    }
}

// Weekly schedule
function renderSchedule() {
    const grid = document.getElementById("scheduleGrid");
    grid.innerHTML = "";

    const today = todayString();

    days.forEach(day => {
        const dayCard = document.createElement("div");
        dayCard.className = "day-card";

        const heading = document.createElement("h3");
        heading.textContent = day;
        dayCard.appendChild(heading);

        const dayTasks = tasks
            .filter(task => {
                if (task.repeatType === "weekly") {
                    return task.day === day;
                }

                const selectedDate = new Date(
                    task.taskDate + "T12:00:00"
                );

                return days[(selectedDate.getDay() + 6) % 7] === day &&
                    task.taskDate >= today;
            })
            .sort((a, b) => {
                if (a.startTime < b.startTime) return -1;
                if (a.startTime > b.startTime) return 1;
                return 0;
            });

        if (dayTasks.length === 0) {
            const empty = document.createElement("p");
            empty.className = "empty-message";
            empty.textContent = "No tasks planned";
            dayCard.appendChild(empty);
        }

        dayTasks.forEach(task => {
            const date = task.repeatType === "once"
                ? task.taskDate
                : getTaskDate(task);

            const taskCard = createTaskCard(task, date);

            if (task.repeatType === "once") {
                const dateInfo = document.createElement("p");
                dateInfo.textContent = `Date: ${task.taskDate}`;
                taskCard.prepend(dateInfo);
            }

            dayCard.appendChild(taskCard);
        });

        grid.appendChild(dayCard);
    });
}

// Navigation
const dashboardPage = document.getElementById("dashboardPage");
const schedulePage = document.getElementById("schedulePage");

document.getElementById("dashboardTab").addEventListener("click", () => {
    dashboardPage.style.display = "block";
    schedulePage.style.display = "none";

    document.getElementById("pageTitle").textContent = "Dashboard";

    document.getElementById("dashboardTab").classList.add("active");
    document.getElementById("scheduleTab").classList.remove("active");

    renderApp();
});

document.getElementById("scheduleTab").addEventListener("click", () => {
    dashboardPage.style.display = "none";
    schedulePage.style.display = "block";

    document.getElementById("pageTitle").textContent = "Weekly Schedule";

    document.getElementById("scheduleTab").classList.add("active");
    document.getElementById("dashboardTab").classList.remove("active");

    renderApp();
});

function renderApp() {
    renderDashboard();
    renderSchedule();
}

// Reminder system
const sentReminders = new Set();

async function enableNotifications() {
    if (!("Notification" in window)) {
        alert("This browser does not support notifications.");
        return false;
    }

    if (Notification.permission === "granted") {
        return true;
    }

    if (Notification.permission === "denied") {
        alert("Notifications are blocked in your browser settings.");
        return false;
    }

    const permission = await Notification.requestPermission();
    return permission === "granted";
}

document.getElementById("addTaskBtn").addEventListener("click", () => {
    enableNotifications();
});

function checkReminders() {
    if (!("Notification" in window) ||
        Notification.permission !== "granted") {
        return;
    }

    const now = new Date();
    const today = todayString();

    tasks.forEach(task => {
        if (!isTaskForDate(task, today)) return;

        if (taskStatus(task, today) === "completed") return;

        const [hours, minutes] = task.startTime.split(":").map(Number);

        const taskTime = new Date();
        taskTime.setHours(hours, minutes, 0, 0);

        const reminderTime = new Date(
            taskTime.getTime() - task.reminderTime * 60 * 1000
        );

        const reminderKey = `${task.id}-${today}`;

        if (
            now >= reminderTime &&
            now < taskTime &&
            !sentReminders.has(reminderKey)
        ) {
            new Notification("MyWeek Reminder", {
                body: `Your task "${task.name}" is coming up!`
            });

            sentReminders.add(reminderKey);
        }

        if (
            task.reminderTime === 0 &&
            now >= taskTime &&
            now.getTime() - taskTime.getTime() < 60000 &&
            !sentReminders.has(reminderKey)
        ) {
            new Notification("MyWeek Reminder", {
                body: `It's time for "${task.name}"!`
            });

            sentReminders.add(reminderKey);
        }
    });
}

// Refresh dashboard and check reminders regularly
renderApp();

setInterval(() => {
    renderApp();
    checkReminders();
}, 15000);
