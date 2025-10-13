"use client";

import React, { useState, useEffect } from "react";
import { Check, Trash2, Plus, Edit2, X, Save } from "lucide-react";
import { supabase } from "../lib/supabase";

export default function ChoreTracker() {
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [newDate, setNewDate] = useState("");
  const [isRepeating, setIsRepeating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editDescription, setEditDescription] = useState("");
  const [editDate, setEditDate] = useState("");

  // Load tasks from Supabase on mount
  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const { data, error } = await supabase
        .from("Task")
        .select("*")
        .order("date", { ascending: true });

      if (error) throw error;
      setTasks(data || []);
    } catch (error) {
      console.error("Error fetching tasks:", error);
    } finally {
      setLoading(false);
    }
  };

  const addTask = async () => {
    if (newTask.trim()) {
      try {
        const baseDate = newDate || getTodayDate();
        const tasksToInsert = [];

        if (isRepeating) {
          // Create 30 days of repeated tasks
          const startDate = new Date(baseDate);
          for (let i = 0; i < 30; i++) {
            const currentDate = new Date(startDate);
            currentDate.setDate(startDate.getDate() + i);
            const dateStr = `${currentDate.getFullYear()}-${String(
              currentDate.getMonth() + 1
            ).padStart(2, "0")}-${String(currentDate.getDate()).padStart(
              2,
              "0"
            )}`;

            tasksToInsert.push({
              description: newTask,
              date: dateStr,
              completed: false,
              repeating: true,
            });
          }
        } else {
          tasksToInsert.push({
            description: newTask,
            date: baseDate,
            completed: false,
            repeating: false,
          });
        }

        const { data, error } = await supabase
          .from("Task")
          .insert(tasksToInsert)
          .select();

        if (error) throw error;

        setTasks([...tasks, ...data]);
        setNewTask("");
        setNewDate("");
        setIsRepeating(false);
      } catch (error) {
        console.error("Error adding task:", error);
      }
    }
  };

  const toggleComplete = async (id) => {
    const task = tasks.find((t) => t.id === id);
    const newCompletedState = !task.completed;

    try {
      const { error } = await supabase
        .from("Task")
        .update({
          completed: newCompletedState,
          completed_at: newCompletedState ? new Date().toISOString() : null,
        })
        .eq("id", id);

      if (error) throw error;

      setTasks(
        tasks.map((t) =>
          t.id === id
            ? {
                ...t,
                completed: newCompletedState,
                completed_at: newCompletedState
                  ? new Date().toISOString()
                  : null,
              }
            : t
        )
      );
    } catch (error) {
      console.error("Error updating task:", error);
    }
  };

  const deleteTask = async (id) => {
    try {
      const { error } = await supabase.from("Task").delete().eq("id", id);

      if (error) throw error;

      setTasks(tasks.filter((task) => task.id !== id));
    } catch (error) {
      console.error("Error deleting task:", error);
    }
  };

  const startEdit = (task) => {
    setEditingId(task.id);
    setEditDescription(task.description);
    setEditDate(task.date);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDescription("");
    setEditDate("");
  };

  const saveEdit = async (id) => {
    if (!editDescription.trim()) {
      alert("Task description cannot be empty");
      return;
    }

    try {
      const { error } = await supabase
        .from("Task")
        .update({
          description: editDescription,
          date: editDate,
        })
        .eq("id", id);

      if (error) throw error;

      setTasks(
        tasks.map((t) =>
          t.id === id
            ? { ...t, description: editDescription, date: editDate }
            : t
        )
      );

      cancelEdit();
    } catch (error) {
      console.error("Error updating task:", error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const [year, month, day] = dateString.split("-");
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const groupAndSortTasks = () => {
    const sorted = [...tasks].sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      return dateA - dateB;
    });

    const grouped = {};
    sorted.forEach((task) => {
      if (!grouped[task.date]) {
        grouped[task.date] = [];
      }
      grouped[task.date].push(task);
    });

    return grouped;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-800 mb-8">Chore Tracker</h1>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-col gap-4">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && addTask()}
              placeholder="Enter a chore..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800"
            />
            <div className="flex gap-4">
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800"
              />
              <button
                onClick={addTask}
                className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2"
              >
                <Plus size={20} />
                Add
              </button>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isRepeating}
                onChange={(e) => setIsRepeating(e.target.checked)}
                className="w-4 h-4 text-blue-500 rounded focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-gray-700">
                Repeat daily (creates 30 days of tasks)
              </span>
            </label>
          </div>
        </div>

        <div className="space-y-6">
          {tasks.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
              No chores yet. Add one above to get started!
            </div>
          ) : (
            Object.entries(groupAndSortTasks()).map(([date, dateTasks]) => (
              <div key={date} className="space-y-3">
                <h2 className="text-lg font-semibold text-gray-700 px-2">
                  {formatDate(date)}
                </h2>
                {dateTasks.map((task) => (
                  <div
                    key={task.id}
                    className={`bg-white rounded-lg shadow-md p-4 flex items-center gap-4 transition-all ${
                      task.completed ? "opacity-60" : ""
                    }`}
                  >
                    {editingId === task.id ? (
                      <>
                        <div className="flex-1 flex flex-col gap-2">
                          <input
                            type="text"
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800"
                          />
                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800"
                          />
                        </div>
                        <button
                          onClick={() => saveEdit(task.id)}
                          className="flex-shrink-0 text-green-600 hover:text-green-800 transition-colors"
                        >
                          <Save size={20} />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="flex-shrink-0 text-gray-500 hover:text-gray-700 transition-colors"
                        >
                          <X size={20} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => toggleComplete(task.id)}
                          className={`flex-shrink-0 w-6 h-6 rounded border-2 flex items-center justify-center transition-colors ${
                            task.completed
                              ? "bg-green-500 border-green-500"
                              : "border-gray-300 hover:border-green-500"
                          }`}
                        >
                          {task.completed && (
                            <Check size={16} className="text-white" />
                          )}
                        </button>

                        <div className="flex-1">
                          <p
                            className={`text-lg ${
                              task.completed
                                ? "line-through text-gray-500"
                                : "text-gray-800"
                            }`}
                          >
                            {task.description}
                            {task.repeating && (
                              <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                                Daily
                              </span>
                            )}
                          </p>
                        </div>

                        <button
                          onClick={() => startEdit(task)}
                          className="flex-shrink-0 text-blue-500 hover:text-blue-700 transition-colors"
                        >
                          <Edit2 size={20} />
                        </button>
                        <button
                          onClick={() => deleteTask(task.id)}
                          className="flex-shrink-0 text-red-500 hover:text-red-700 transition-colors"
                        >
                          <Trash2 size={20} />
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
