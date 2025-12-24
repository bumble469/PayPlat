import { useState } from "react";
import apiUri from "../api/api.jsx";

const AuthComponent = ({ setLoggedIn, showSnackbar }) => {
    const [tab, setTab] = useState("login");
    const [form, setForm] = useState({ name: "", email: "", password: "" });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await apiUri.post("/api/auth/login", {
                email: form.email,
                password: form.password
            });

            console.log("res:", res.data); 

            if (res.status === 200) {
                showSnackbar("Login Success!", "success");
                setLoggedIn(true);
            }

        } catch (err) {
            setError("Invalid credentials");
            showSnackbar(
                err?.response?.data?.message || "Login failed",
                "error"
            );
            setLoggedIn(false);

        } finally {
            setLoading(false);
        }
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            await apiUri.post("/api/auth/signup", form).then((res) => {
                showSnackbar("Account Created!", "success");
            });
            setTab("login");
        } catch {
            setError("Signup failed");
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = () => {
        window.location.href = `${import.meta.env.VITE_API_URL}/auth/google`;
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-blue-50 px-4">
            <div className="w-full max-w-md bg-white rounded-2xl border border-blue-100 p-6 sm:p-8">

                <div className="flex mb-6 bg-blue-100 rounded-lg p-1">
                    <button
                        onClick={() => setTab("login")}
                        className={`flex-1 py-2 text-sm font-medium rounded-md transition cursor-pointer ${tab === "login"
                            ? "bg-white text-blue-600 shadow-sm"
                            : "text-blue-500"
                            }`}
                    >
                        Login
                    </button>
                    <button
                        onClick={() => setTab("signup")}
                        className={`flex-1 py-2 text-sm font-medium rounded-md transition cursor-pointer ${tab === "signup"
                            ? "bg-white text-blue-600 shadow-sm"
                            : "text-blue-500"
                            }`}
                    >
                        Signup
                    </button>
                </div>

                {error && (
                    <p className="mb-3 text-sm text-red-600 text-center">
                        {error}
                    </p>
                )}

                <div className="relative h-[220px]">

                    {tab === "login" ? (
                        <form onSubmit={handleLogin} className="h-full">

                            <div className="space-y-4 pb-16">
                                <input
                                    type="email"
                                    name="email"
                                    placeholder="Email"
                                    value={form.email}
                                    onChange={handleChange}
                                    required
                                    className="w-full px-4 py-2.5 border border-blue-200 rounded-lg text-sm
                                    focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />

                                <input
                                    type="password"
                                    name="password"
                                    placeholder="Password"
                                    value={form.password}
                                    onChange={handleChange}
                                    required
                                    className="w-full px-4 py-2.5 border border-blue-200 rounded-lg text-sm
                                    focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <button
                                disabled={loading}
                                className="absolute bottom-0 left-0 right-0 w-full py-2.5
                                            bg-blue-600 text-white rounded-lg text-sm font-medium
                                            hover:bg-blue-700 transition disabled:opacity-70
                                            flex items-center justify-center cursor-pointer"
                            >
                                {loading ? (
                                    <>
                                        <svg
                                            className="animate-spin h-5 w-5 text-white"
                                            xmlns="http://www.w3.org/2000/svg"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                        >
                                            <circle
                                                className="opacity-25"
                                                cx="12"
                                                cy="12"
                                                r="10"
                                                stroke="currentColor"
                                                strokeWidth="4"
                                            />
                                            <path
                                                className="opacity-75"
                                                fill="currentColor"
                                                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                                            />
                                        </svg>
                                    </>
                                ) : (
                                    "Login"
                                )}
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handleSignup} className="h-full">
                            <div className="space-y-4 pb-16">
                                <input
                                    type="text"
                                    name="name"
                                    placeholder="Name"
                                    value={form.name}
                                    onChange={handleChange}
                                    required
                                    className="w-full px-4 py-2.5 border border-blue-200 rounded-lg text-sm
                                    focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />

                                <input
                                    type="email"
                                    name="email"
                                    placeholder="Email"
                                    value={form.email}
                                    onChange={handleChange}
                                    required
                                    className="w-full px-4 py-2.5 border border-blue-200 rounded-lg text-sm
                                    focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />

                                <input
                                    type="password"
                                    name="password"
                                    placeholder="Password"
                                    value={form.password}
                                    onChange={handleChange}
                                    required
                                    className="w-full px-4 py-2.5 border border-blue-200 rounded-lg text-sm
                                    focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <button
                                disabled={loading}
                                aria-busy={loading}
                                className="absolute bottom-0 left-0 right-0 w-full py-2.5
                                bg-blue-600 text-white rounded-lg text-sm font-medium
                                hover:bg-blue-700 transition disabled:opacity-70
                                flex items-center justify-center cursor-pointer"
                            >
                                {loading ? (
                                    <svg
                                        className="animate-spin h-5 w-5 text-white"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                    >
                                        <circle
                                            className="opacity-25"
                                            cx="12"
                                            cy="12"
                                            r="10"
                                            stroke="currentColor"
                                            strokeWidth="4"
                                        />
                                        <path
                                            className="opacity-75"
                                            fill="currentColor"
                                            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                                        />
                                    </svg>
                                ) : (
                                    "Signup"
                                )}
                            </button>
                        </form>
                    )}
                </div>

                <div className="my-6 text-center text-xs text-blue-400 font-bold">
                    OR
                </div>

                <button
                    onClick={handleGoogleLogin}
                    className="w-full py-2.5 border border-blue-300 text-blue-600 rounded-lg
                text-sm font-medium hover:bg-blue-50 transition"
                >
                    Continue with Google
                </button>
            </div>
        </div>
    );
};

export default AuthComponent;
