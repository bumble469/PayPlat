import { useEffect } from "react";

const Snackbar = ({ open, message, type = "info", onClose, duration = 3000 }) => {
    useEffect(() => {
        if (!open) return;

        const timer = setTimeout(onClose, duration);
        return () => clearTimeout(timer);
    }, [open, duration, onClose]);

    if (!open) return null;

    const colors = {
        success: "bg-green-600",
        error: "bg-red-600",
        info: "bg-blue-600",
        warning: "bg-yellow-500 text-black"
    };

    return (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50">
            <div className={`px-4 py-2 rounded-lg shadow-lg text-sm text-white animate-slide-up ${colors[type]}`}>
                {message}
            </div>
        </div>
    )
}

export default Snackbar;