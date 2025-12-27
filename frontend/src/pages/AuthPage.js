import { useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AuthPage({ onAuth }) {
  const [isLogin, setIsLogin] = useState(true);
  const [pseudonym, setPseudonym] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!pseudonym.trim() || !password.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isLogin ? "/auth/login" : "/auth/register";
      const response = await axios.post(`${API}${endpoint}`, {
        pseudonym: pseudonym.trim(),
        password,
      });

      toast.success(isLogin ? "Welcome back!" : "Welcome to the forest!");
      onAuth(response.data);
    } catch (error) {
      const message = error.response?.data?.detail || "Something went wrong";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: "#FDFBF7" }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold mb-2" style={{ fontFamily: "Playfair Display, serif", color: "#2D2A26" }}>
            NicePanda
          </h1>
          <p className="text-lg" style={{ fontFamily: "Inter, sans-serif", color: "#616161" }}>
            Your safe forest for authentic thoughts
          </p>
        </div>

        <motion.div
          className="bg-white rounded-3xl shadow-xl p-8"
          whileHover={{ boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)" }}
        >
          <div className="flex justify-center mb-6">
            <div className="inline-flex rounded-full bg-gray-100 p-1">
              <button
                data-testid="login-tab-button"
                onClick={() => setIsLogin(true)}
                className={`px-6 py-2 rounded-full transition-all ${
                  isLogin ? "bg-white shadow-sm" : "text-gray-500"
                }`}
                style={{ fontFamily: "Inter, sans-serif" }}
              >
                Login
              </button>
              <button
                data-testid="register-tab-button"
                onClick={() => setIsLogin(false)}
                className={`px-6 py-2 rounded-full transition-all ${
                  !isLogin ? "bg-white shadow-sm" : "text-gray-500"
                }`}
                style={{ fontFamily: "Inter, sans-serif" }}
              >
                Register
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2" style={{ fontFamily: "Inter, sans-serif", color: "#2D2A26" }}>
                Pseudonym
              </label>
              <input
                data-testid="pseudonym-input"
                type="text"
                value={pseudonym}
                onChange={(e) => setPseudonym(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300"
                placeholder="Choose your forest name..."
                style={{ fontFamily: "Inter, sans-serif" }}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ fontFamily: "Inter, sans-serif", color: "#2D2A26" }}>
                Password
              </label>
              <input
                data-testid="password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300"
                placeholder="Your secret key..."
                style={{ fontFamily: "Inter, sans-serif" }}
              />
            </div>

            <motion.button
              data-testid="auth-submit-button"
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 rounded-full text-white font-medium shadow-lg"
              style={{ backgroundColor: "#2D2A26", fontFamily: "Inter, sans-serif" }}
            >
              {loading ? "..." : isLogin ? "Enter the Forest" : "Join the Forest"}
            </motion.button>
          </form>
        </motion.div>
      </motion.div>
    </div>
  );
}