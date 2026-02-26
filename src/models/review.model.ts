import { Schema, model, type Document, type Types } from 'mongoose';

export interface IReview extends Document {
    user: Types.ObjectId;
    book: Types.ObjectId;
    rating: number;
    content: string;
    // Thuộc tính Dashboard & Kiểm duyệt
    status: 'pending' | 'approved' | 'hidden';
    likes: number;
    reportCount: number;
    isEdited: boolean;
}

const reviewSchema = new Schema<IReview>({
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    book: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    content: { type: String, required: true },
    status: { type: String, enum: ['pending', 'approved', 'hidden'], default: 'approved' },
    likes: { type: Number, default: 0 },
    reportCount: { type: Number, default: 0 },
    isEdited: { type: Boolean, default: false }
}, { timestamps: true });

export default model<IReview>('Review', reviewSchema);