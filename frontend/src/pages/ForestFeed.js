import { useState, useEffect } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { Leaf, User, PawPrint, Heart } from "lucide-react";
import { toast } from "sonner";
import ComposerModal from "../components/ComposerModal";
import MoodCard from "../components/MoodCard";
import { useNavigate } from "react-router-dom";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ForestFeed({ token, user, onLogout }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showComposer, setShowComposer] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await axios.get(`${API}/posts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPosts(response.data);
    } catch (error) {
      toast.error("Failed to load posts");
    } finally {
      setLoading(false);
    }
  };

  const handlePostCreated = (newPost) => {
    setPosts([newPost, ...posts]);
    setShowComposer(false);
  };

  const handlePawprint = async (postId) => {
    try {
      const response = await axios.post(`${API}/posts/${postId}/pawprint`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      setPosts(posts.map(post => 
        post.id === postId 
          ? { ...post, pawprints: response.data.pawprints, pawprinted_by: response.data.pawprinted ? [...(post.pawprinted_by || []), user.user_id] : (post.pawprinted_by || []).filter(id => id !== user.user_id) }
          : post
      ));
    } catch (error) {
      toast.error("Failed to pawprint");
    }
  };

  const handleHug = async (postId) => {
    try {
      const response = await axios.post(`${API}/posts/${postId}/hug`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      setPosts(posts.map(post => 
        post.id === postId 
          ? { ...post, hugs: response.data.hugs, hugged_by: response.data.hugged ? [...(post.hugged_by || []), user.user_id] : (post.hugged_by || []).filter(id => id !== user.user_id) }
          : post
      ));
    } catch (error) {
      toast.error("Failed to send hug");
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#FDFBF7" }}>
      {/* Navbar */}
      <nav className="sticky top-0 z-40 backdrop-blur-lg bg-white/80 border-b border-gray-200/40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 
            data-testid="nicepanda-logo"
            className="text-3xl font-bold cursor-pointer" 
            style={{ fontFamily: "Playfair Display, serif", color: "#2D2A26" }}
            onClick={() => navigate("/")}
          >
            NicePanda
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-sm" style={{ fontFamily: "Inter, sans-serif", color: "#616161" }}>
              {user?.pseudonym}
            </span>
            <button
              data-testid="profile-button"
              onClick={() => navigate("/profile")}
              className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            >
              <User size={20} color="#2D2A26" />
            </button>
          </div>
        </div>
      </nav>

      {/* Feed */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            >
              <Leaf size={32} color="#2D2A26" />
            </motion.div>
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-xl mb-4" style={{ fontFamily: "Playfair Display, serif", color: "#616161" }}>
              The forest is quiet. Be the first to share your thoughts.
            </p>
          </div>
        ) : (
          <div className="columns-1 md:columns-2 lg:columns-3 gap-4 space-y-4">
            {posts.map((post, index) => (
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
      </div>

      {/* Floating Action Button */}
      <motion.button
        data-testid="compose-button"
        onClick={() => setShowComposer(true)}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        className="fixed bottom-8 right-8 h-16 w-16 rounded-full shadow-2xl flex items-center justify-center z-50"
        style={{ backgroundColor: "#2D2A26" }}
      >
        <Leaf size={28} color="white" />
      </motion.button>

      {/* Composer Modal */}
      <AnimatePresence>
        {showComposer && (
          <ComposerModal
            token={token}
            onClose={() => setShowComposer(false)}
            onPostCreated={handlePostCreated}
          />
        )}
      </AnimatePresence>
    </div>
  );
}