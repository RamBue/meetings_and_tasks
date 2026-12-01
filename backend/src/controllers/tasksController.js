import Task from "../models/task.js";
import { notifyChange } from "../config/socket.js";
import { pick } from "../utils/sanitize.js";
import { handleError } from "../utils/errors.js";

// Felder, die ein Client setzen darf
const TASK_FIELDS = [
  "title",
  "category",
  "description",
  "meetingId",
  "agendaItemId",
  "assignedUser",
  "status",
  "dueDate",
];

// GET all tasks
export async function getAllTasks(req, res) {
  try {
    const { status, meetingId, agendaItemId, assignedUser } = req.query;

    const filter = {};

    // Filter by status
    if (status) {
      filter.status = status;
    }

    // Filter by meeting
    if (meetingId) {
      filter.meetingId = meetingId;
    }

    // Filter by agenda item
    if (agendaItemId) {
      filter.agendaItemId = agendaItemId;
    }

    if (assignedUser) {
      filter.assignedUser = assignedUser;
    }

    const tasks = await Task.find(filter)
      .populate("meetingId", "title startsAt")
      .sort({ dueDate: 1 });

    res.status(200).json(tasks);
  } catch (error) {
    console.error("Error in getTasks controller", error);
    handleError(res, error);
  }
}

// GET single task
export async function getTaskById(req, res) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found!" });
    res.json(task);
  } catch (error) {
    console.error("Error in getAllTasks controller", error);
    handleError(res, error);
  }
}

// CREATE task
export async function createTask(req, res) {
  try {
    const task = pick(req.body, TASK_FIELDS);
    if (task.status === "done") task.completedAt = new Date();
    const newTask = new Task(task);
    const savedTask = await newTask.save();
    notifyChange("task", "created", savedTask._id);
    res.status(201).json(savedTask);
  } catch (error) {
    console.error("Error in createTask controller", error);
    handleError(res, error);
  }
}

// UPDATE task
export async function updateTask(req, res) {
  try {
    const updates = pick(req.body, TASK_FIELDS);

    // Zeitpunkt des Erledigens nur beim Wechsel des Status festhalten
    if (updates.status !== undefined) {
      const existing = await Task.findById(req.params.id).select("status");
      if (existing && updates.status === "done" && existing.status !== "done") {
        updates.completedAt = new Date();
      } else if (updates.status !== "done") {
        updates.completedAt = null;
      }
    }

    const updatedTask = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    });
    if (!updatedTask)
      return res.status(404).json({ message: "Task not found" });

    notifyChange("task", "updated", updatedTask._id);
    res.status(200).json(updatedTask);
  } catch (error) {
    console.error("Error in updateTask controller", error);
    handleError(res, error);
  }
}

// DELETE task
export async function deleteTask(req, res) {
  try {
    const deletedTask = await Task.findByIdAndDelete(req.params.id);
    if (!deletedTask)
      return res.status(404).json({ message: "Task not found" });
    notifyChange("task", "deleted", deletedTask._id);
    res.status(200).json({ message: "Task deleted successfully!" });
  } catch (error) {
    console.error("Error in deleteTask controller", error);
    handleError(res, error);
  }
}
