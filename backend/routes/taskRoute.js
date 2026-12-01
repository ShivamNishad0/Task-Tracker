import express from 'express';
import authMiddleware from '../middleware/auth.js';

import { getTasks,
    createTask,
    getTaskById,
    updateTask,
    deleteTask,
    chatbotQuery,
    getTaskSuggestions,
    generateSubtasks
 } from '../controllers/taskController.js';


const taskRouter = express.Router();


// Example route to get all tasks (you can modify this as needed)
taskRouter.route('/gp')
.get(authMiddleware,getTasks)
.post(authMiddleware,createTask);

taskRouter.route('/chatbot/query')
.post(authMiddleware, chatbotQuery);

taskRouter.route('/chatbot/suggestions')
.get(authMiddleware, getTaskSuggestions);

taskRouter.route('/ai/subtasks')
.post(authMiddleware, generateSubtasks);

taskRouter.route('/:id/gp')
.get(authMiddleware,getTaskById)
.put(authMiddleware,updateTask)
.delete(authMiddleware,deleteTask);

export default taskRouter;
