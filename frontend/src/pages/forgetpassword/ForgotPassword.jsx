import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast, Toaster } from "sonner";
import {
    Mail,
    ShieldCheck,
    Lock,
    Eye,
    EyeOff,
    ArrowLeft,
    ArrowRight,
    Loader2,
    Check,
    Circle,
    CheckCircle2
} from "lucide-react";

import styles from "./ForgotPassword.module.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const RESEND_SECONDS = 30;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const holdFor = (started, ms) =>
    wait(Math.max(0, ms - (Date.now() - started)));
const formatTime = (s) => `0:${String(s).padStart(2, "0")}`;

function ForgotPassword() {
    const navigate = useNavigate();

    const [step, setStep] = useState(1);
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [resetToken, setResetToken] = useState("");

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [done, setDone] = useState(false);

    // "" | "chk" | "ok" | "bad"  -> door animation state (step 1)
    const [doorState, setDoorState] = useState("");
    const [emailMsg, setEmailMsg] = useState(null);

    // "idle" | "verifying" | "ok" | "bad"  -> OTP boxes state (step 2)
    const [otpStatus, setOtpStatus] = useState("idle");
    const [cooldown, setCooldown] = useState(0);

    const otpRefs = useRef([]);
    const otpRef = useRef("");
    otpRef.current = otp;

    const updateOtp = (value) => {
        otpRef.current = value;
        setOtp(value);
    };

    const focusBox = (index) => {
        setTimeout(() => otpRefs.current[index]?.focus(), 0);
    };

    // Resend countdown
    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);

    // Focus first OTP box when step 2 opens
    useEffect(() => {
        if (step === 2) focusBox(0);
    }, [step]);

    // ---------- STEP 1: Send OTP ----------
    
const handleSendOtp = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
        return toast.error("Please enter your registered email");
    }

    const started = Date.now();

    try {
        setLoading(true);
        setEmailMsg({ type: "", text: "Checking..." });
        setDoorState("chk");

        const response = await axios.post(
            `${API}/api/customers/forgot-password`,
            { email: email.trim().toLowerCase() }
        );

        await holdFor(started, 900);

        if (response.data.success !== true) {
            setDoorState("bad");
            setEmailMsg({
                type: "r",
                text: response.data.message || "Email not registered."
            });
            return;
        }

        setDoorState("ok");
        setEmailMsg({
            type: "g",
            text: "Email found. OTP sent."
        });

        toast.success(response.data.message);
        setCooldown(RESEND_SECONDS);

        await wait(2000);
        setStep(2);

    } catch (error) {
        await holdFor(started, 900);

        if (error.response) {
            setDoorState("bad");
            setEmailMsg({
                type: "r",
                text: error.response.data?.message ||
                    "No account found with this email."
            });
        } else {
            setDoorState("");
            setEmailMsg(null);
            toast.error("Unable to send OTP");
        }
    } finally {
        setLoading(false);
    }
};


    // ---------- STEP 2: Verify OTP ----------
    const handleOtpChange = (index, value) => {
        const digit = value.replace(/\D/g, "").slice(-1);
        const current = otpRef.current;

        const next = digit
            ? (current.slice(0, index) + digit + current.slice(index + 1)).slice(0, 6)
            : current.slice(0, index) + current.slice(index + 1);

        updateOtp(next);

        if (digit && index < 5) focusBox(index + 1);
    };

    const handleOtpKeyDown = (index, e) => {
        if (e.key === "Backspace" && !otpRef.current[index] && index > 0) {
            e.preventDefault();
            updateOtp(otpRef.current.slice(0, index - 1));
            focusBox(index - 1);
        }
        if (e.key === "ArrowLeft" && index > 0) focusBox(index - 1);
        if (e.key === "ArrowRight" && index < 5) focusBox(index + 1);
    };

    const handleOtpPaste = (e) => {
        e.preventDefault();
        const pasted = e.clipboardData
            .getData("text")
            .replace(/\D/g, "")
            .slice(0, 6);
        if (!pasted) return;
        updateOtp(pasted);
        focusBox(pasted.length === 6 ? 5 : pasted.length);
    };

    const handleOtpFocus = (index, e) => {
        // no gaps: always land on the first empty box
        if (index > otpRef.current.length) {
            otpRefs.current[otpRef.current.length]?.focus();
            return;
        }
        e.target.select();
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();

        if (!/^\d{6}$/.test(otp)) {
            return toast.error("Enter a valid 6-digit OTP");
        }

        const started = Date.now();

        try {
            setLoading(true);
            setOtpStatus("verifying");

            const response = await axios.post(
                `${API}/api/customers/verify-reset-otp`,
                {
                    email: email.trim().toLowerCase(),
                    otp
                }
            );

            await holdFor(started, 1100);

            setResetToken(response.data.resetToken);
            setOtpStatus("ok");
            toast.success("OTP verified successfully!");
            setLoading(false);

            await wait(1500);
            setStep(3);

        } catch (error) {
            await holdFor(started, 1100);

            setOtpStatus("bad");
            toast.error(
                error.response?.data?.message || "OTP verification failed"
            );

            await wait(2000);
            updateOtp("");
            setOtpStatus("idle");
            focusBox(0);
        } finally {
            setLoading(false);
        }
    };

    // RESEND OTP
   
const handleResendOtp = async () => {
    try {
        setResending(true);

        const response = await axios.post(
            `${API}/api/customers/forgot-password`,
            { email: email.trim().toLowerCase() }
        );

        if (response.data.success !== true) {
            toast.error(
                response.data.message || "Unable to resend OTP"
            );
            return;
        }

        updateOtp("");
        setOtpStatus("idle");
        setCooldown(RESEND_SECONDS);
        focusBox(0);
        toast.success(response.data.message);

    } catch (error) {
        toast.error(
            error.response?.data?.message || "Unable to resend OTP"
        );
    } finally {
        setResending(false);
    }
};

    const handleChangeEmail = () => {
        setStep(1);
        updateOtp("");
        setOtpStatus("idle");
        setDoorState("");
        setEmailMsg(null);
        setCooldown(0);
    };

    // ---------- STEP 3: Reset Password ----------
    const passwordRules = [
        {
            label: "6–12 characters",
            ok: newPassword.length >= 6 && newPassword.length <= 12
        },
        { label: "Uppercase letter", ok: /[A-Z]/.test(newPassword) },
        { label: "Special character", ok: /[^A-Za-z0-9]/.test(newPassword) }
    ];

    const score = passwordRules.filter((r) => r.ok).length;
    const strengthClass = !newPassword
        ? ""
        : ["weak", "weak", "okay", "strong"][score];
    const strengthLabel = !newPassword
        ? ""
        : ["Weak", "Weak", "Okay", "Strong"][score];

    const passwordsMatch =
        confirmPassword && confirmPassword === newPassword;
    const passwordsMismatch =
        confirmPassword && confirmPassword !== newPassword;

    const handleResetPassword = async (e) => {
        e.preventDefault();

        const passwordPattern =
            /^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{6,12}$/;

        if (!passwordPattern.test(newPassword)) {
            return toast.error(
                "Password must be 6-12 characters with an uppercase letter and special character"
            );
        }

        if (newPassword !== confirmPassword) {
            return toast.error("Passwords do not match");
        }

        try {
            setLoading(true);

            const response = await axios.post(
                `${API}/api/customers/reset-password`,
                {
                    email: email.trim().toLowerCase(),
                    resetToken,
                    newPassword,
                    confirmPassword
                }
            );

            setDone(true);

            toast.success(
                response.data.message || "Password reset successfully!"
            );

            setTimeout(() => {
                navigate("/login");
            }, 1500);

        } catch (error) {
            toast.error(
                error.response?.data?.message || "Password reset failed"
            );
        } finally {
            setLoading(false);
        }
    };

    const emailWrapperClass = `${styles.inputWrapper} ${doorState === "ok" ? styles.good : doorState === "bad" ? styles.bad : ""
        }`;

    return (
        <div className={styles.page}>
            <Toaster position="top-right" richColors />

            <div className={styles.card}>

                <div className={styles.brand}>
                    <div className={styles.logo}>PC</div>
                    <h2>Print <span>Cafe</span></h2>
                </div>

                <div className={styles.iconWrapper}>
                    {step === 1 && <Mail />}
                    {step === 2 && <ShieldCheck />}
                    {step === 3 && <Lock />}
                </div>

                <div className={styles.heading}>
                    <h1>
                        {step === 1 && "Forgot Password?"}
                        {step === 2 && "Verify OTP"}
                        {step === 3 && "Create New Password"}
                    </h1>

                    <p>
                        {step === 1 &&
                            "Enter your registered email address to receive a verification code."}

                        {step === 2 &&
                            `We've sent a 6-digit OTP to ${email}.`}

                        {step === 3 &&
                            "Create a strong password for your account."}
                    </p>
                </div>

                <div className={styles.progress}>
                    {[1, 2, 3].map((number) => (
                        <div
                            key={number}
                            className={`${styles.progressStep} ${step >= number ? styles.active : ""
                                }`}
                        />
                    ))}
                </div>

                {/* STEP 1 */}
                {step === 1 && (
                    <form onSubmit={handleSendOtp}>

                        <label htmlFor="fp-email" className={styles.label}>
                            Email Address
                        </label>

                        <div className={emailWrapperClass}>
                            <Mail className={styles.fieldIcon} />
                            <input
                                id="fp-email"
                                type="email"
                                placeholder="Enter your registered email"
                                value={email}
                                readOnly={loading || doorState === "ok"}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    if (doorState) setDoorState("");
                                    if (emailMsg) setEmailMsg(null);
                                }}
                                required
                            />

                            {/* Door */}
                            <div
                                className={`${styles.door} ${doorState ? styles[doorState] : ""
                                    }`}
                                aria-hidden="true"
                            >
                                <div className={styles.doorFrame}>
                                    <div className={styles.doorInside} />
                                    <svg
                                        className={styles.person}
                                        viewBox="0 0 10 18"
                                    >
                                        <circle cx="5" cy="3" r="2.6" fill="#F97316" />
                                        <rect x="1.5" y="6.5" width="7" height="8" rx="3" fill="#F97316" />
                                        <rect x="2" y="14" width="2" height="4" rx="1" fill="#EA580C" />
                                        <rect x="6" y="14" width="2" height="4" rx="1" fill="#EA580C" />
                                    </svg>
                                    <div className={styles.doorPanel} />
                                </div>
                            </div>
                        </div>

                        <div
                            className={`${styles.msg} ${emailMsg?.type ? styles[emailMsg.type] : ""
                                }`}
                            role="status"
                        >
                            {emailMsg?.text}
                        </div>

                        <button
                            type="submit"
                            className={`${styles.primaryButton} ${doorState === "ok" ? styles.doneButton : ""
                                }`}
                            disabled={loading || doorState === "ok"}
                        >
                            {doorState === "ok" ? (
                                <>
                                    <CheckCircle2 /> OTP sent
                                </>
                            ) : loading ? (
                                <>
                                    <Loader2 className={styles.spinner} />
                                    Sending OTP...
                                </>
                            ) : (
                                <>
                                    Send OTP <ArrowRight />
                                </>
                            )}
                        </button>

                    </form>
                )}

                {/* STEP 2 */}
                {step === 2 && (
                    <form onSubmit={handleVerifyOtp}>

                        <label className={styles.label}>6-Digit OTP</label>

                        <div
                            className={`${styles.otp} ${otpStatus === "verifying"
                                    ? styles.ver
                                    : otpStatus === "ok"
                                        ? styles.ok
                                        : otpStatus === "bad"
                                            ? styles.bad
                                            : ""
                                }`}
                        >
                            {[0, 1, 2, 3, 4, 5].map((i) => (
                                <input
                                    key={i}
                                    ref={(el) => (otpRefs.current[i] = el)}
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete={i === 0 ? "one-time-code" : "off"}
                                    maxLength={1}
                                    aria-label={`OTP digit ${i + 1}`}
                                    value={otp[i] || ""}
                                    readOnly={otpStatus !== "idle"}
                                    style={{ "--i": i }}
                                    onChange={(e) =>
                                        handleOtpChange(i, e.target.value)
                                    }
                                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                                    onPaste={handleOtpPaste}
                                    onFocus={(e) => handleOtpFocus(i, e)}
                                />
                            ))}
                        </div>

                        <div
                            className={`${styles.msg} ${otpStatus === "ok"
                                    ? styles.g
                                    : otpStatus === "bad"
                                        ? styles.r
                                        : ""
                                }`}
                            role="status"
                        >
                            {otpStatus === "verifying" && "Verifying..."}
                            {otpStatus === "ok" && "OTP verified. Taking you to the next step..."}
                            {otpStatus === "bad" && "That code is wrong. Try again."}
                        </div>

                        <button
                            type="submit"
                            className={`${styles.primaryButton} ${otpStatus === "ok" ? styles.doneButton : ""
                                }`}
                            disabled={loading || otpStatus !== "idle"}
                        >
                            {otpStatus === "ok" ? (
                                <>
                                    <CheckCircle2 /> Verified
                                </>
                            ) : loading ? (
                                <>
                                    <Loader2 className={styles.spinner} />
                                    Verifying...
                                </>
                            ) : (
                                <>
                                    Verify OTP <ArrowRight />
                                </>
                            )}
                        </button>

                        <div className={styles.linkRow}>
                            <button
                                type="button"
                                className={styles.backButton}
                                onClick={handleChangeEmail}
                            >
                                <ArrowLeft /> Change Email
                            </button>

                            <button
                                type="button"
                                className={`${styles.backButton} ${styles.resendButton}`}
                                onClick={handleResendOtp}
                                disabled={resending || loading || cooldown > 0}
                            >
                                {resending
                                    ? "Sending..."
                                    : cooldown > 0
                                        ? `Resend OTP in ${formatTime(cooldown)}`
                                        : "Resend OTP"}
                            </button>
                        </div>

                    </form>
                )}

                {/* STEP 3 */}
                {step === 3 && (
                    <form onSubmit={handleResetPassword}>

                        <label htmlFor="fp-new" className={styles.label}>
                            New Password
                        </label>

                        <div className={styles.inputWrapper}>
                            <Lock className={styles.fieldIcon} />
                            <input
                                id="fp-new"
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter new password"
                                value={newPassword}
                                onChange={(e) =>
                                    setNewPassword(e.target.value)
                                }
                                required
                            />

                            <button
                                type="button"
                                className={styles.eyeButton}
                                onClick={() =>
                                    setShowPassword(!showPassword)
                                }
                                aria-label="Toggle password visibility"
                            >
                                {showPassword ? <EyeOff /> : <Eye />}
                            </button>
                        </div>

                        <div className={styles.meterRow}>
                            <div className={styles.meter}>
                                {[0, 1, 2].map((i) => (
                                    <i
                                        key={i}
                                        className={
                                            newPassword && i < Math.max(score, 1)
                                                ? styles[strengthClass]
                                                : ""
                                        }
                                    />
                                ))}
                            </div>
                            <span
                                className={`${styles.strengthLabel} ${strengthClass ? styles[strengthClass] : ""
                                    }`}
                            >
                                {strengthLabel}
                            </span>
                        </div>

                        <div className={styles.chips}>
                            {passwordRules.map((rule) => (
                                <span
                                    key={rule.label}
                                    className={`${styles.chip} ${rule.ok ? styles.chipOn : ""
                                        }`}
                                >
                                    {rule.ok ? <Check /> : <Circle />}
                                    {rule.label}
                                </span>
                            ))}
                        </div>

                        <label htmlFor="fp-confirm" className={styles.label}>
                            Confirm Password
                        </label>

                        <div
                            className={`${styles.inputWrapper} ${passwordsMatch
                                    ? styles.good
                                    : passwordsMismatch
                                        ? styles.bad
                                        : ""
                                }`}
                        >
                            <Lock className={styles.fieldIcon} />
                            <input
                                id="fp-confirm"
                                type={showConfirmPassword ? "text" : "password"}
                                placeholder="Confirm new password"
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                }
                                required
                            />

                            <button
                                type="button"
                                className={styles.eyeButton}
                                onClick={() =>
                                    setShowConfirmPassword(!showConfirmPassword)
                                }
                                aria-label="Toggle confirm password visibility"
                            >
                                {showConfirmPassword ? <EyeOff /> : <Eye />}
                            </button>
                        </div>

                        <div
                            className={`${styles.msg} ${passwordsMatch
                                    ? styles.g
                                    : passwordsMismatch
                                        ? styles.r
                                        : ""
                                }`}
                            role="status"
                        >
                            {passwordsMatch && "Passwords match"}
                            {passwordsMismatch && "Passwords don't match"}
                        </div>

                        <button
                            type="submit"
                            className={`${styles.primaryButton} ${done ? styles.doneButton : ""
                                }`}
                            disabled={loading || done}
                        >
                            {done ? (
                                <>
                                    <CheckCircle2 /> Password updated
                                </>
                            ) : loading ? (
                                <>
                                    <Loader2 className={styles.spinner} />
                                    Resetting...
                                </>
                            ) : (
                                <>
                                    Reset Password <ArrowRight />
                                </>
                            )}
                        </button>

                    </form>
                )}

                <button
                    type="button"
                    className={`${styles.backButton} ${styles.loginLink}`}
                    onClick={() => navigate("/login")}
                >
                    <ArrowLeft /> Back to Login
                </button>

                <div className={styles.footer}>
                    © {new Date().getFullYear()} Print Cafe. All rights reserved.
                </div>

            </div>
        </div>
    );
}

export default ForgotPassword;