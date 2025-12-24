import jwt from "jsonwebtoken";

export const accessTokenMiddleware = (req, res, next) => {
    const accessToken = req.cookies.access_token;
    if(!accessToken) {
        return res.status(401).json({ message: "Missing access token" });
    }
    try{
        const payload = jwt.verify(accessToken, process.env.JWT_SECRET);
        req.user = { id: payload.sub };
        next();
    }
    catch(err){
        return 
    }
}

export const csrfTokenMiddleware = (req, res, next) => {
    if(["GET", "HEAD", "OPTIONS"].includes(req.method)){
        return next();
    }

    const csrfCookie = req.cookies.csrf_token;
    const csrfHeader = req.headers["x-csrf-token"];

    if(!csrfCookie || !csrfHeader){
        return res.status(403).json({message: "missing csrf token!"});
    }

    if(csrfCookie !== csrfHeader){
        return res.status(403).json({message: "invalid csrf token!"});
    }
    
    next();
}