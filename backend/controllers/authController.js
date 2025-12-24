import axios from "axios";
import pool from "../config/db.js";
import { signAccessToken, generateRefreshToken, generateCsrfToken } from "../utils/tokens.js";
import { OAuth2Client } from "google-auth-library";
import crypto from "crypto";
import argon2 from "argon2";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateAccNo = () => {
    return crypto.randomInt(1e11, 1e12)
}

export const googleLogin = (req, res) => {
    const redirectUrl = process.env.MY_ORIGIN+"/auth/google/callback";
    const state = crypto.randomBytes(16).toString("hex");
    res.cookie("oauth_state", state, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === "production"
    })

    const url = "https://accounts.google.com/o/oauth2/v2/auth?"+
        new URLSearchParams({
            client_id: process.env.GOOGLE_CLIENT_ID,
            redirect_uri: redirectUrl,
            response_type: "code",
            scope: "openid email profile",
            access_type: "offline",
            prompt: "consent",
            state
        });
    res.redirect(url)
}

export const googleCallback = async (req, res) => {
    if(req.query.state !== req.cookies.oauth_state){
        return res.status(401).json({ message:"Invalid OAuth State!" });
    }
    res.clearCookie("oauth_state");
    const code = req.query.code
    try{
        const tokenRes = await axios.post("https://oauth2.googleapis.com/token", {
            code,
            client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET,
            redirect_uri: `${process.env.MY_ORIGIN}/auth/google/callback`,
            grant_type: "authorization_code"
        })

        const { id_token } = tokenRes.data

        const ticket = await googleClient.verifyIdToken({
            idToken: id_token,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const googleId = payload.sub;
        const email = payload.email;
        const name = payload.name;
        const avatar = payload.picture;

        const {rows} = await pool.query(
            `
            INSERT INTO users (email, name, avatar, auth_provider, provider_id, created_at, last_login)
            VALUES ($1, $2, $3, 'google', $4, NOW(), NOW())
            ON CONFLICT (auth_provider, provider_id)
            DO UPDATE SET last_login = NOW()
            RETURNING id, email, name;
            `,
            [email, name, avatar, googleId]
        )

        const user = rows[0];
        const acc_no = generateAccNo();

        await pool.query(
            `
            INSERT INTO accounts (user_id, acc_no, balance, currency, status, created_at, updated_at)
            VALUES ($1, $2, 0, 'INR', 1, NOW(), NOW())
            ON CONFLICT (user_id) DO NOTHING;
            `,
            [user.id, acc_no]
        );

        const appToken = signAccessToken(user.id)

        const refreshToken = generateRefreshToken();
        const refreshHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

        await pool.query(
            `INSERT INTO refresh_tokens(user_id, token_hash, expires_at)
            VALUES($1, $2, NOW() + INTERVAL '7 days')`,
            [user.id, refreshHash]
        )

        const csrfToken = generateCsrfToken();

        const access_csrf_age = 15 * 60 * 1000;
        const refresh_age = 7 * 24 * 60 * 60 * 1000;

        res.cookie("csrf_token", csrfToken, {
            httpOnly: false,
            sameSite: 'lax',
            secure: false,
            maxAge: access_csrf_age
        })

        res.cookie("access_token", appToken, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: access_csrf_age
        });

        res.cookie("refresh_token", refreshToken, {
            httpOnly: true,
            sameSite: "strict",
            secure: false,
            maxAge: refresh_age
        })

        res.redirect("http://localhost:5173/dashboard")
    } catch(err){
        res.status(500).json({error: `OAuth failed: ${err}`});
    }
}

export const signup = async (req, res) => {
    const { name, email, password } = req.body;
    if(!name || !email || !password){
        return res.status(400).json({ message: "Missing fields" });
    }

    try{
        const existingUser = await pool.query(
            "SELECT 1 FROM users WHERE email = $1",
            [email]
        )
        if(existingUser.rowCount > 0){
            return res.status(409).json({message: "User already exists!"})
        }
        const passwordHash = await argon2.hash(password);

        const { rows } = await pool.query(
            `INSERT INTO users(name, email, auth_provider, password_hash, created_at) 
            VALUES ($1, $2, $3, $4, NOW()) RETURNING id, email, name;
            `,
            [name, email, 'credentials', passwordHash]
        )

        const user = rows[0];
        const acc_no = generateAccNo();

        await pool.query(
            `
            INSERT INTO accounts (user_id, acc_no, balance, currency, status, created_at, updated_at)
            VALUES ($1, $2, 0, 'INR', 1, NOW(), NOW())
            ON CONFLICT (user_id) DO NOTHING;
            `,
            [user.id, acc_no]
        );

        return res.status(201).json({message: "User created!"});
    } catch(err){
        console.log("error during signup: ", err)
        return res.status(500).json({message:"error during signup"})
    }
}

export const standardLogin = async (req, res) => {
    const { email, password } = req.body;
    if(!email || !password) return res.status(400).json({message: "email or password missing!"});

    try{
        const userExistence = await pool.query(
            "SELECT id, password_hash FROM users WHERE email = $1",
            [email]
        )

        if(userExistence.rowCount === 0){
            return res.status(401).json({message: "No such user!"});
        }

        const user = userExistence.rows[0];
        
        const is_pass_valid = await argon2.verify(user.password_hash, password);

        if(!is_pass_valid){
            return res.status(401).json({ message: "Invalid credentials" });
        }

        await pool.query(
            "UPDATE users SET last_login = NOW() WHERE id = $1",
            [user.id]
        )

        const accessToken = signAccessToken(user.id);
        const refreshToken = generateRefreshToken();
        const csrfToken = generateCsrfToken();

        const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
        await pool.query(
            `INSERT INTO refresh_tokens(user_id, token_hash, expires_at)
            VALUES($1, $2, NOW() + INTERVAL '7 days')`,
            [user.id, refreshTokenHash]
        )
        
        res.cookie("access_token", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: 'lax',
            maxAge: 15 * 60 * 1000
        }).cookie("refresh_token", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000
        }).cookie("csrf_token", csrfToken, {
            httpOnly: false,
            secure: process.env.NODE_ENV === "production"   ,
            sameSite: 'lax',
            maxAge: 15 * 60 * 1000
        }).status(200).json({ message: "Login Success!" })
    } catch(err){
        console.log("error during login: ", err);
        return res.status(500).json({ message: "error during login"})
    }
}

export const refresh = async (req, res) => {
  const refreshToken = req.cookies.refresh_token;
  if (!refreshToken) {
    return res.status(401).json({ message: "Missing refresh token" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const refreshHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    const tokenRes = await client.query(
      `
      SELECT user_id, expires_at
      FROM refresh_tokens
      WHERE token_hash = $1
      FOR UPDATE
      `,
      [refreshHash]
    );

    if (tokenRes.rowCount === 0) {
      await client.query("ROLLBACK");

      res.clearCookie("access_token");
      res.clearCookie("refresh_token");
      res.clearCookie("csrf_token");

      return res.status(403).json({ message: "Invalid refresh token" });
    }

    const { user_id, expires_at } = tokenRes.rows[0];

    if (new Date(expires_at) < new Date()) {
      await client.query(
        "DELETE FROM refresh_tokens WHERE token_hash = $1",
        [refreshHash]
      );

      await client.query("COMMIT");

      res.clearCookie("access_token");
      res.clearCookie("refresh_token");
      res.clearCookie("csrf_token");

      return res.status(403).json({ message: "Refresh token expired" });
    }

    // Rotate refresh token
    await client.query(
      "DELETE FROM refresh_tokens WHERE token_hash = $1",
      [refreshHash]
    );

    const newAccessToken = signAccessToken(user_id);
    const newRefreshToken = generateRefreshToken();
    const newCsrfToken = generateCsrfToken();

    const newRefreshHash = crypto
      .createHash("sha256")
      .update(newRefreshToken)
      .digest("hex");

    await client.query(
      `
      INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
      VALUES ($1, $2, NOW() + INTERVAL '7 days')
      `,
      [user_id, newRefreshHash]
    );

    await client.query("COMMIT");

    res
      .cookie("access_token", newAccessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 15 * 60 * 1000
      })
      .cookie("refresh_token", newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000
      })
      .cookie("csrf_token", newCsrfToken, {
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 15 * 60 * 1000
      })
      .status(200)
      .json({ message: "Token refreshed" });

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("error during token refresh:", err);
    return res.status(500).json({ message: "Token refresh failed" });
  } finally {
    client.release();
  }
};

export const me = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.name, u.avatar, a.acc_no
       FROM users u LEFT JOIN accounts a ON u.id = a.user_id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = rows[0];

    return res.status(200).json({
      authenticated: true,
      user
    });
  } catch (err) {
    console.error("ME ROUTE ERROR:", err);
    return res.status(500).json({ message: "Failed to fetch user" });
  }
};

export const logout = async (req, res) => {
    const refreshToken = req.cookies.refresh_token;
    try{
        if(refreshToken){
            const refreshHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
            await pool.query(
                "DELETE FROM refresh_tokens WHERE token_hash = $1",
                [refreshHash]
            );
        }
        res.clearCookie("access_token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        })
        .clearCookie("refresh_token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict"
        })
        .clearCookie("csrf_token", {
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        }).sendStatus(204);
    } catch(err){
        console.log("error during logout: ", err);
        res.status(500).json({message: "Logout failed!"})
    }
}
