import { Schema, model, type Document, type Types } from 'mongoose';

export interface IWishlist extends Document {
    user: Types.ObjectId;
    book: Types.ObjectId;
}

const wishlistSchema = new Schema<IWishlist>({
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    book: { type: Schema.Types.ObjectId, ref: 'Book', required: true }
}, { timestamps: true });

wishlistSchema.index({ user: 1, book: 1 }, { unique: true });

export default model<IWishlist>('Wishlist', wishlistSchema);