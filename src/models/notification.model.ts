import { Schema, model, type Document, type Types } from 'mongoose';

export interface INotification extends Document {
    user: Types.ObjectId;
    message: string;
    type: 'info' | 'warning' | 'success';
    isRead: boolean;
    createdAt: Date;
}

const notificationSchema = new Schema<INotification>({
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true },
    type: { type: String, enum: ['info', 'warning', 'success'], default: 'info' },
    isRead: { type: Boolean, default: false }
}, { timestamps: true });

export default model<INotification>('Notification', notificationSchema);