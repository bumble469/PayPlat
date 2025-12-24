import jwt from "jsonwebtoken";
import crypto from "crypto"

export const signAccessToken = (userId) => {
    return jwt.sign(
        {sub: userId},
        process.env.JWT_SECRET,
        {expiresIn: "15m"}
    )
}

export const generateRefreshToken = () => {
    return crypto.randomBytes(32).toString("hex");
}

export const generateCsrfToken = () => {
    return crypto.randomBytes(32).toString("hex");
}