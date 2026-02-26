import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Định nghĩa Interface cho từng Chương
 */
interface IChapter {
    _id?: Types.ObjectId; // Thêm để TypeScript nhận diện ID tự sinh của Mongoose
    vol: number;          // Tập sách
    chapter_num: number;  // Số chương
    title: string;
    content: string;
}

/**
 * Định nghĩa Interface cho Sách
 */
export interface IBook extends Document {
    isbn: string;
    title: string;
    author: string;
    year: number;
    image?: string;
    description?: string;
    chapters: IChapter[];
    // Các thuộc tính phục vụ Dashboard & Analytics
    category: string;
    tags: string[];
    status: 'draft' | 'published' | 'archived';
    views: number;
    totalReadingTime: number; 
}

const bookSchema = new Schema<IBook>({
    isbn: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    author: { type: String, required: true },
    year: { type: Number, required: true },
    image: { type: String, default: 'images/default-book.png' },
    description: { type: String },
    chapters: [{
        vol: { type: Number, required: true },
        chapter_num: { type: Number, required: true },
        title: { type: String, required: true },
        content: { type: String, required: true }
    }],
    category: { type: String, default: "Chưa phân loại" },
    tags: [{ type: String }],
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'published' },
    views: { type: Number, default: 0 },
    totalReadingTime: { type: Number, default: 0 }
}, { timestamps: true });

export default model<IBook>('Book', bookSchema);