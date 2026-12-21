
import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Toaster, toast } from "sonner";
import { Loader2, Eye, EyeOff, Download } from "lucide-react";
import styles from "./CustomerLogin.module.css";

function CustomerLogin() {
  const navigate = useNavigate();

  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (isLoading) return;

    setIsLoading(true);

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/customers/login`,
        {
          mobile: mobile.trim(),
          password,
        }
      );

      localStorage.setItem("customerToken", response.data.token);

      if (response.data.customer?._id) {
        localStorage.setItem(
          "xeroxCustomerId",
          response.data.customer._id
        );
      }

      toast.success("Login successful!");

      setTimeout(() => {
        navigate("/upload");
      }, 1000);
    } catch (error) {
      const status = error.response?.status;

      const message =
        status >= 500
          ? "Server error. Please try again later."
          : error.response?.data?.message ||
          "Login failed. Please try again.";

      toast.error(message, {
        duration: 3000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.loginPage}>
      <a
        href="https://printcaffe.in/downloads/PrintCafe.apk"
        download="PrintCafe.apk"
        className={styles.downloadAppButton}
      >
        <Download size={20} />
        DOWNLOAD AS  APP
      </a>
      <div className={styles.loginContainer}>
        <Toaster position="top-right" richColors duration={3000} />

        <h1 className={styles.h1}>WELCOME BACK</h1>

        <form onSubmit={handleLogin} autoComplete="on">
          <div className={styles.formGroup}>
            <label htmlFor="phone">Phone Number</label>
            <input
              id="phone"
              name="username"
              type="tel"
              inputMode="numeric"
              autoComplete="username"
              placeholder="Enter Your Phone Number"
              value={mobile}
              onChange={(e) =>
                setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              maxLength={10}
              minLength={10}
              pattern="[0-9]{10}"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password">Password</label>

            <div className={styles.passwordWrapper}>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter Your Password"
                value={password}
                onChange={(e) => setPassword(e.target.value.slice(0, 12))}
                maxLength={12}
                minLength={6}
                required
              />

              <button
                type="button"
                className={styles.eyeButton}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className={styles.loginButton}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className={styles.spin} />
                LOGGING IN...
              </>
            ) : (
              "LOGIN"
            )}
          </button>
        </form>

        <button
          type="button"
          className={styles.forgotPasswordButton}
          onClick={() => navigate("/forgot-password")}
        >
          Forgot Password
        </button>

        <p className={styles.footerText}>
          Welcome back! Please login to continue.
        </p>

        <p className={styles.registerRow}>
          No account?{" "}
          <button
            type="button"
            onClick={() => navigate("/register")}
            className={styles.registerButton}
          >
            Register
          </button>
        </p>

        
      </div>
    </div>
  );
}

export default CustomerLogin;
