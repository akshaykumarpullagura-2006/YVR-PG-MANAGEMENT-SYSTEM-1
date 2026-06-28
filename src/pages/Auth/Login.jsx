import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../../services/authService";
import { motion } from "framer-motion";
import { Building2, ShieldCheck, Zap, Layers } from "lucide-react";
import { toast } from "sonner";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await login(email, password);
      toast.success("Successfully logged in!");
      navigate("/building");
    } catch (err) {
      console.error(err);
      switch (err.code) {
        case "auth/invalid-credential":
          setError("Invalid email or password.");
          break;
        case "auth/user-not-found":
          setError("User not found.");
          break;
        case "auth/wrong-password":
          setError("Incorrect password.");
          break;
        default:
          setError("Authentication failed. Please check your credentials.");
      }
      toast.error("Failed to authenticate.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Animated Left Branding Panel */}
      <div className="login-left">
        <motion.div
          className="logo flex items-center gap-3"
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="logo-box p-2.5 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-600/25">
            <Building2 size={24} />
          </div>
          <div>
            <h1>HAIL MARY</h1>
            <p className="logo-sub">Premium PG Management Platform</p>
          </div>
        </motion.div>

        <div className="hero">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.4 }}
          >
            <span className="tag flex items-center gap-1.5 self-start">
              <Zap size={14} />
              <span>Smart • Secure • Simple</span>
            </span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            Manage Every Building,
            <br />
            Every Room,
            <br />
            Every Payment
            <br />
            <span className="gradient-text">From One Dashboard.</span>
          </motion.h2>

          <motion.p
            className="hero-desc"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.5 }}
          >
            Hail Mary helps PG owners manage students, rent collections,
            expenses, inventory, complaints, and analytics in one place.
          </motion.p>

          {/* Core Feature Badges */}
          <motion.div 
            className="feature-pills flex flex-wrap gap-4 mt-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.6 }}
          >
            <div className="feature-pill flex items-center gap-2 px-3.5 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs font-semibold text-slate-600">
              <ShieldCheck size={14} className="text-emerald-500" />
              <span>Secure Transactions</span>
            </div>
            <div className="feature-pill flex items-center gap-2 px-3.5 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs font-semibold text-slate-600">
              <Layers size={14} className="text-blue-500" />
              <span>Multi-Building Scaling</span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right Login Action Panel */}
      <div className="login-right">
        <motion.form
          className="login-card"
          onSubmit={handleLogin}
          initial={{ opacity: 0, y: 30, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">
            Welcome Back 👋
          </h2>

          <p className="mt-2 mb-8 text-slate-500 text-sm font-medium">
            Login to continue managing your properties
          </p>

          {/* Email field */}
          <div className="mb-5">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Email
            </label>
            <motion.input
              whileFocus={{ scale: 1.01 }}
              type="email"
              placeholder="Enter your email"
              className="w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 text-sm font-medium text-slate-700 placeholder-slate-400"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {/* Password field */}
          <div className="mb-6">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Password
            </label>
            <motion.input
              whileFocus={{ scale: 1.01 }}
              type="password"
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 text-sm font-medium text-slate-700 placeholder-slate-400"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <motion.p
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-red-500 text-sm font-semibold mb-4"
            >
              {error}
            </motion.p>
          )}

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-base font-bold text-white transition duration-300 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 shadow-lg shadow-blue-500/20 cursor-pointer border-none"
          >
            {loading ? "Signing In..." : "Login"}
          </motion.button>

          <p className="mt-8 text-center text-xs text-slate-400 font-medium">
            © 2026 Hail Mary • PG Management Platform
          </p>
        </motion.form>
      </div>
    </div>
  );
}

export default Login;