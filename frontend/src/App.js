import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import AuthPage from "./pages/AuthPage";
import ForestFeed from "./pages/ForestFeed";
import ProfilePage from "./pages/ProfilePage";
import { Toaster } from "sonner";
import "@/App.css";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user") || "null"));

  useEffect(() => {
    if (token && user) {
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
    } else {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
  }, [token, user]);

  const handleAuth = (authData) => {
    setToken(authData.token);
    setUser({ pseudonym: authData.pseudonym, user_id: authData.user_id });
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              token ? (
                <ForestFeed token={token} user={user} onLogout={handleLogout} />
              ) : (
                <Navigate to="/auth" replace />
              )
            }
          />
          <Route
            path="/auth"
            element={
              token ? (
                <Navigate to="/" replace />
              ) : (
                <AuthPage onAuth={handleAuth} />
              )
            }
          />
          <Route
            path="/profile"
            element={
              token ? (
                <ProfilePage token={token} user={user} onLogout={handleLogout} />
              ) : (
                <Navigate to="/auth" replace />
              )
            }
          />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default App;