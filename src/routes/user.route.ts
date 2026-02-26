import { Router } from 'express';
import { 
    getUsers, 
    updateUserRole, 
    deleteUser, 
    updateProfile, 
    toggleBanUser , 
    getProfile
} from '../controllers/user.controller.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

// Route cá nhân
router.put('/profile', protect, updateProfile);

// Route quản trị
router.get('/', protect, authorize('admin'), getUsers);
router.patch('/:id/role', protect, authorize('admin'), updateUserRole);
router.patch('/:id/ban', protect, authorize('admin'), toggleBanUser);
router.delete('/:id', protect, authorize('admin'), deleteUser);
router.get('/profile', protect, getProfile);

export default router;