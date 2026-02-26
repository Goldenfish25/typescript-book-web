// Danh sách từ khóa nhạy cảm (Luan có thể mở rộng thêm)
const BANNED_KEYWORDS = [
    'lừa đảo', 'spam', 'hack', 'đánh bài', 'chửi thề', 
    'phản động', 'web rác', 'xấu'
];

/**
 * Kiểm tra nội dung có chứa từ cấm không
 */
export const checkSensitiveContent = (content: string): { isClean: boolean, foundWord: string | null } => {
    const lowerContent = content.toLowerCase();
    for (const word of BANNED_KEYWORDS) {
        if (lowerContent.includes(word)) {
            return { isClean: false, foundWord: word };
        }
    }
    return { isClean: true, foundWord: null };
};