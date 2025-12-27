import { useState, useEffect } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { X, Plus } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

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

export default function ComposerModal({ token, onClose, onPostCreated }) {
  const [content, setContent] = useState("");
  const [selectedMood, setSelectedMood] = useState(null);
  const [moods, setMoods] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCustomMood, setShowCustomMood] = useState(false);
  const [customMoodName, setCustomMoodName] = useState("");

  useEffect(() => {
    fetchMoods();
  }, []);

  const fetchMoods = async () => {
    try {
      const response = await axios.get(`${API}/moods`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMoods([...response.data.system_moods, ...response.data.custom_moods]);
    } catch (error) {
      toast.error("Failed to load moods");
    }
  };

  const handleCreateCustomMood = async () => {
    if (!customMoodName.trim()) {
      toast.error("Please enter a mood name");
      return;
    }

    const randomColors = [
      { bg: "#FFE5E5", text: "#8B0000", border: "#FFB6C1" },
      { bg: "#E5F5FF", text: "#003D5C", border: "#B3D9FF" },
      { bg: "#FFF5E5", text: "#8B4500", border: "#FFD9B3" },
      { bg: "#F0E5FF", text: "#4B0082", border: "#D9B3FF" },
      { bg: "#E5FFF0", text: "#006400", border: "#B3FFD9" },
    ];

    const randomColor = randomColors[Math.floor(Math.random() * randomColors.length)];

    try {
      const response = await axios.post(
        `${API}/moods/custom`,
        {
          name: customMoodName.trim().toLowerCase(),
          bg_color: randomColor.bg,
          text_color: randomColor.text,
          border_color: randomColor.border,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMoods([...moods, response.data]);
      setSelectedMood(response.data.name);
      setCustomMoodName("");
      setShowCustomMood(false);
      toast.success("Custom mood created!");
    } catch (error) {
      toast.error("Failed to create custom mood");
    }
  };

  const handlePost = async () => {
    if (!content.trim()) {
      toast.error("Please write something");
      return;
    }

    if (!selectedMood) {
      toast.error("Please select a mood");
      return;
    }

    if (content.length > 500) {
      toast.error("Content exceeds 500 characters");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        `${API}/posts`,
        {
          content: content.trim(),
          mood: selectedMood,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success("Thought shared with the forest!");
      onPostCreated(response.data);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to post");
    } finally {
      setLoading(false);
    }
  };

  const getMoodColors = (moodName) => {
    const systemMood = MOOD_COLORS[moodName];
    if (systemMood) return systemMood;

    const customMood = moods.find(m => m.name === moodName);
    if (customMood) {
      return {
        bg: customMood.bg_color,
        text: customMood.text_color,
        border: customMood.border_color,
      };
    }

    return MOOD_COLORS.neutral;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl shadow-xl p-8 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold" style={{ fontFamily: "Playfair Display, serif", color: "#2D2A26" }}>
            Share Your Thoughts
          </h2>
          <button
            data-testid="close-composer-button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          >
            <X size={20} color="#2D2A26" />
          </button>
        </div>

        {/* Content Input */}
        <textarea
          data-testid="post-content-textarea"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What's on your mind, dear panda?"
          className="w-full bg-transparent border-none text-2xl md:text-3xl placeholder:text-gray-400 focus:ring-0 resize-none min-h-[200px] p-0 leading-relaxed mb-4"
          style={{ fontFamily: "Playfair Display, serif", outline: "none" }}
          maxLength={500}
        />

        <div className="text-right text-sm mb-6" style={{ fontFamily: "Inter, sans-serif", color: "#616161" }}>
          {content.length}/500
        </div>

        {/* Mood Selector */}
        <div className="mb-6">
          <p className="text-sm font-medium mb-3" style={{ fontFamily: "Inter, sans-serif", color: "#2D2A26" }}>
            How are you feeling?
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            {moods.map((mood) => {
              const colors = getMoodColors(mood.name);
              const isSelected = selectedMood === mood.name;

              return (
                <motion.button
                  key={mood.name}
                  data-testid={`mood-button-${mood.name}`}
                  onClick={() => setSelectedMood(mood.name)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-4 py-2 rounded-full transition-all"
                  style={{
                    backgroundColor: colors.bg,
                    color: colors.text,
                    border: `2px solid ${isSelected ? colors.text : colors.border}`,
                    fontFamily: "Inter, sans-serif",
                    fontWeight: isSelected ? "600" : "400",
                  }}
                >
                  {mood.name.charAt(0).toUpperCase() + mood.name.slice(1)}
                </motion.button>
              );
            })}

            {/* Add Custom Mood Button */}
            <motion.button
              data-testid="add-custom-mood-button"
              onClick={() => setShowCustomMood(!showCustomMood)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-4 py-2 rounded-full border-2 border-dashed border-gray-300 hover:border-gray-400 transition-colors"
              style={{ fontFamily: "Inter, sans-serif", color: "#616161" }}
            >
              <Plus size={16} className="inline mr-1" />
              Custom
            </motion.button>
          </div>

          {/* Custom Mood Creator */}
          {showCustomMood && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 flex gap-2"
            >
              <input
                data-testid="custom-mood-input"
                type="text"
                value={customMoodName}
                onChange={(e) => setCustomMoodName(e.target.value)}
                placeholder="Enter mood name..."
                className="flex-1 px-4 py-2 rounded-full border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300"
                style={{ fontFamily: "Inter, sans-serif" }}
              />
              <button
                data-testid="create-custom-mood-button"
                onClick={handleCreateCustomMood}
                className="px-6 py-2 rounded-full bg-gray-800 text-white hover:bg-gray-700 transition-colors"
                style={{ fontFamily: "Inter, sans-serif" }}
              >
                Create
              </button>
            </motion.div>
          )}
        </div>

        {/* Post Button */}
        <motion.button
          data-testid="share-post-button"
          onClick={handlePost}
          disabled={loading || !content.trim() || !selectedMood}
          whileHover={{ scale: loading ? 1 : 1.02 }}
          whileTap={{ scale: loading ? 1 : 0.98 }}
          className="w-full py-3 rounded-full text-white font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: "#2D2A26", fontFamily: "Inter, sans-serif" }}
        >
          {loading ? "Sharing..." : "Share with the Forest"}
        </motion.button>
      </motion.div>
    </motion.div>
  );
}