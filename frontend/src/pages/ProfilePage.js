import { useState, useEffect } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { ArrowLeft, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import MoodCard from "../components/MoodCard";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MOOD_COLORS = {
  joy: "#FFF9C4",
  sadness: "#E3F2FD",
  anger: "#FFCDD2",
  fear: "#E1BEE7",
  disgust: "#C8E6C9",
  surprise: "#FFE0B2",
  neutral: "#F5F5F5",
  hope: "#E0F2F1",
  love: "#F8BBD0",
  melancholy: "#D7CCC8",
  anxious: "#F3E5F5",
  grateful: "#FFF8E1",
  peaceful: "#E8F5E9",
  excited: "#FCE4EC",
  lonely: "#ECEFF1",
};

export default function ProfilePage({ token, user, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${API}/profile/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProfile(response.data);
    } catch (error) {
      toast.error("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const handlePawprint = async (postId) => {
    try {
      const response = await axios.post(`${API}/posts/${postId}/pawprint`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      setProfile({
        ...profile,
        posts: profile.posts.map(post => 
          post.id === postId 
            ? { ...post, pawprints: response.data.pawprints }
            : post
        )
      });
    } catch (error) {
      toast.error("Failed to pawprint");
    }
  };

  const handleHug = async (postId) => {
    try {
      const response = await axios.post(`${API}/posts/${postId}/hug`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      setProfile({
        ...profile,
        posts: profile.posts.map(post => 
          post.id === postId 
            ? { ...post, hugs: response.data.hugs }
            : post
        )
      });
    } catch (error) {
      toast.error("Failed to send hug");
    }
  };

  const chartData = profile?.mood_stats.map(stat => ({
    name: stat.mood.charAt(0).toUpperCase() + stat.mood.slice(1),
    value: stat.count,
    color: MOOD_COLORS[stat.mood] || "#F5F5F5"
  })) || [];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#FDFBF7" }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="text-2xl"
        >
          🐼
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#FDFBF7" }}>
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-lg border-b border-gray-200/40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            data-testid="back-button"
            onClick={() => navigate("/")}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft size={20} color="#2D2A26" />
          </button>
          <h1 className="text-2xl font-bold" style={{ fontFamily: "Playfair Display, serif", color: "#2D2A26" }}>
            My Forest
          </h1>
          <button
            data-testid="logout-button"
            onClick={onLogout}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          >
            <LogOut size={20} color="#2D2A26" />
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Profile Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h2 className="text-4xl font-bold mb-2" style={{ fontFamily: "Playfair Display, serif", color: "#2D2A26" }}>
            {profile?.user.pseudonym}
          </h2>
          <p className="text-lg" style={{ fontFamily: "Inter, sans-serif", color: "#616161" }}>
            {profile?.total_posts} thoughts shared
          </p>
        </motion.div>

        {/* Mood Chart */}
        {chartData.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-3xl shadow-lg p-8 mb-8"
          >
            <h3 className="text-2xl font-semibold mb-6 text-center" style={{ fontFamily: "Playfair Display, serif", color: "#2D2A26" }}>
              Your Emotional Landscape
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>
        )}

        {/* Posts Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h3 className="text-2xl font-semibold mb-6" style={{ fontFamily: "Playfair Display, serif", color: "#2D2A26" }}>
            Your Thoughts
          </h3>
          {profile?.posts.length === 0 ? (
            <p className="text-center py-16" style={{ fontFamily: "Playfair Display, serif", color: "#616161" }}>
              You haven't shared any thoughts yet.
            </p>
          ) : (
            <div className="columns-1 md:columns-2 lg:columns-3 gap-4 space-y-4">
              {profile?.posts.map((post, index) => (
                <MoodCard
                  key={post.id}
                  post={post}
                  onPawprint={handlePawprint}
                  onHug={handleHug}
                  currentUserId={user?.user_id}
                  index={index}
                />
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}