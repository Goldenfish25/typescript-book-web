import { Schema, model, type Document, type Types } from 'mongoose';

export interface IProgress extends Document {
    user: Types.ObjectId;
    book: Types.ObjectId;
    readChapters: Types.ObjectId[]; // Lưu ID của các chương đã đọc xong
    lastChapterRead: Types.ObjectId; // ID chương cuối cùng vừa mở (Mới)
    lastReadAt: Date;               // Thời gian đọc cuối cùng (Mới)
}

const progressSchema = new Schema<IProgress>({
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    book: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
    readChapters: [{ type: Schema.Types.ObjectId }],
    lastChapterRead: { type: Schema.Types.ObjectId },
    lastReadAt: { type: Date, default: Date.now }
}, { timestamps: true });

progressSchema.index({ user: 1, book: 1 }, { unique: true });

export default model<IProgress>('Progress', progressSchema);