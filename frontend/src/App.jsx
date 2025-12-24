import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import AuthComponent from "./pages/auth.jsx";
import Dashboard from "./pages/dashboard.jsx";
import Snackbar from "./components/snackbar.jsx";
import apiUri from "./api/api.jsx";
import apiRefresh from "./api/refresh.jsx";
import "./App.css";
import { useAuth } from "./context/authContext.jsx";

function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const { setUser } = useAuth();
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    type: "info"
  });

  const showSnackbar = (message, type = "info") => {
    setSnackbar({ open: true, message, type });
  };

  useEffect(() => {
    const checkAuth = async () => {
      try {
        apiRefresh(() => apiUri.get("/api/auth/me")).then((res) => {
          setUser(res.data.user)
          setLoggedIn(true);
        });
      } catch {
        setLoggedIn(false);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  if (loading) return <p>Loading...</p>;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={loggedIn ? <Navigate to="/dashboard" /> : <AuthComponent setLoggedIn={setLoggedIn} showSnackbar={showSnackbar} />} />
        <Route path="/dashboard" element={loggedIn ? <Dashboard setLoggedIn={setLoggedIn} showSnackbar={showSnackbar} /> : <Navigate to="/" replace /> }/>
      </Routes>
      <Snackbar
        open={snackbar.open}
        message={snackbar.message}
        type={snackbar.type}
        onClose={() =>
          setSnackbar({ ...snackbar, open: false })
        }
      />
    </BrowserRouter>
  );
}

export default App;
