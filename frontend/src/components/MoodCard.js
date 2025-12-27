import { motion } from "framer-motion";
import { PawPrint, Heart } from "lucide-react";

const MOOD_COLORS = {
  joy: { bg: "#FFF9C4", text: "#5D4037", border: "#FFF59D" },
  sadness: { bg: "#E3F2FD", text: "#0D47A1", border: "#BBDEFB" },
  anger: { bg: "#FFCDD2", text: "#B71C1C", border: "#EF9A9A" },
  fear: { bg: "#E1BEE7", text: "#4A148C", border: "#CE93D8" },
  disgust: { bg: "#C8E6C9", text: "#1B5E20", border: "#A5D6A7" },
  surprise: { bg: "#FFE0B2", text: "#E65100", border: "#FFCC80" },
  neutral: { bg: "#F5F5F5", text: "#616161", border: "#E0E0E0" },
  hope: { bg: "#E0F2F1", text: "#004D40", border: "#B2DFDB" },
  love: { bg: "#F8BBD0", text: "#880E4F", border: "#F48FB1" },
  melancholy: { bg: "#D7CCC8", text: "#3E2723", border: "#BCAAA4" },
  anxious: { bg: "#F3E5F5", text: "#4A148C", border: "#E1BEE7" },
  grateful: { bg: "#FFF8E1", text: "#F57F17", border: "#FFECB3" },
  peaceful: { bg: "#E8F5E9", text: "#1B5E20", border: "#C8E6C9" },
  excited: { bg: "#FCE4EC", text: "#C2185B", border: "#F8BBD0" },
  lonely: { bg: "#ECEFF1", text: "#455A64", border: "#CFD8DC" },
};

export default function MoodCard({ post, onPawprint, onHug, currentUserId, index }) {
  const colors = MOOD_COLORS[post.mood] || MOOD_COLORS.neutral;
  const isPawprinted = post.pawprinted_by?.includes(currentUserId);
  const isHugged = post.hugged_by?.includes(currentUserId);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: "easeOut", delay: index * 0.05 }}
      className="break-inside-avoid mb-4 rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 cursor-pointer relative overflow-hidden group"
      style={{
        backgroundColor: colors.bg,
        borderLeft: `4px solid ${colors.border}`,
        boxShadow: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
      }}
      whileHover={{
        boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
      }}
      data-testid={`mood-card-${post.id}`}
    >
      {/* Hug Glow Effect */}
      {isHugged && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.5, 1] }}
          transition={{ duration: 0.6 }}
          className="absolute inset-0 rounded-2xl"
          style={{
            background: `radial-gradient(circle at center, rgba(255, 182, 193, 0.3) 0%, transparent 70%)`,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Content */}
      <p
        className="text-lg leading-relaxed mb-4"
        style={{
          fontFamily: "Playfair Display, serif",
          color: colors.text,
          wordBreak: "break-word",
        }}
      >
        {post.content}
      </p>

      {/* Footer */}
      <div className="flex items-center justify-between mt-4">
        <div className="flex items-center gap-4">
          <motion.button
            data-testid={`pawprint-button-${post.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onPawprint(post.id);
            }}
            whileTap={{ scale: 1.2 }}
            className="flex items-center gap-1 transition-colors"
            style={{ color: colors.text }}
          >
            <PawPrint
              size={18}
              fill={isPawprinted ? colors.text : "none"}
              strokeWidth={isPawprinted ? 0 : 2}
            />
            <span className="text-sm" style={{ fontFamily: "Inter, sans-serif" }}>
              {post.pawprints || 0}
            </span>
          </motion.button>

          <motion.button
            data-testid={`hug-button-${post.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onHug(post.id);
            }}
            whileTap={{ scale: [1, 1.3, 1] }}
            className="flex items-center gap-1 transition-colors"
            style={{ color: colors.text }}
          >
            <Heart
              size={18}
              fill={isHugged ? colors.text : "none"}
              strokeWidth={isHugged ? 0 : 2}
            />
            <span className="text-sm" style={{ fontFamily: "Inter, sans-serif" }}>
              {post.hugs || 0}
            </span>
          </motion.button>
        </div>

        <div className="text-right">
          <p
            className="text-xs font-medium mb-1"
            style={{ fontFamily: "Inter, sans-serif", color: colors.text }}
          >
            {post.pseudonym}
          </p>
          <p
            className="text-xs opacity-60"
            style={{ fontFamily: "Inter, sans-serif", color: colors.text }}
          >
            {post.mood}
          </p>
        </div>
      </div>
    </motion.div>
  );
}