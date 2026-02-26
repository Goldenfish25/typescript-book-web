import { Schema, model, type Document } from 'mongoose';

export interface IUser extends Document {
    username: string;
    password: string;
    role: 'user' | 'admin';
    isBanned: boolean;
    banReason: string;
    // Thuộc tính Dashboard
    lastLogin: Date;
    preferredGenres: string[];
    totalComments: number;
    isOnline: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const userSchema = new Schema<IUser>({
    username: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    isBanned: { type: Boolean, default: false },
    banReason: { type: String, default: "" },
    lastLogin: { type: Date, default: Date.now },
    preferredGenres: [{ type: String }],
    totalComments: { type: Number, default: 0 },
    isOnline: { type: Boolean, default: false }
}, { timestamps: true });

export const User = model<IUser>('User', userSchema);