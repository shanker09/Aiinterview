import jwt from "jsonwebtoken"


const isAuth = async (req,res,next) => {
    try {
        let { token } = req.cookies

        if (!token) {
            console.warn("isAuth: missing token cookie", {
                path: req.path,
                headers: req.headers,
            })
            return res.status(400).json({ message: "user does not have a token" })
        }

        const verifyToken = jwt.verify(token, process.env.JWT_SECRET)

        if (!verifyToken) {
            console.warn("isAuth: invalid token", {
                token,
                path: req.path,
            })
            return res.status(400).json({ message: "user does not have a valid token" })
        }

        req.userId = verifyToken.userId
        next()
    } catch (error) {
        console.error("isAuth error", error)
        return res.status(500).json({ message: `isAuth error ${error}` })
    }
}

export default isAuth